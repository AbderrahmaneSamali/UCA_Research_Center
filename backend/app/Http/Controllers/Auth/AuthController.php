<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Providers\AppServiceProvider;
use App\Support\UserPayload;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', Str::lower($data['email']))->first();

        if (! $user || ! $user->hasPassword() || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => 'Email ou mot de passe incorrect.',
            ]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'email' => 'Ce compte est désactivé. Contactez l’administrateur.',
            ]);
        }

        $user->forceFill(['last_login_at' => now()])->save();
        // Les sessions abandonnées (inactives depuis 2 heures) sont effacées.
        $user->tokens()->get()->filter(fn ($t) => AppServiceProvider::inactif($t))->each->delete();
        $token = $user->createToken('portail-centres')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => UserPayload::make($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => UserPayload::make($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Déconnexion effectuée.']);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'telephone' => ['nullable', 'string', 'max:40'],
        ]);
        $user->update($data);

        return response()->json(['message' => 'Profil mis à jour.', 'user' => UserPayload::make($user)]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', 'different:current_password', PasswordRule::defaults()],
        ], [
            'current_password.required' => 'Saisissez votre mot de passe actuel.',
            'current_password.current_password' => 'Le mot de passe actuel est incorrect.',
            'password.required' => 'Saisissez le nouveau mot de passe.',
            'password.confirmed' => 'Les deux mots de passe ne correspondent pas.',
            'password.different' => 'Le nouveau mot de passe doit être différent de l’actuel.',
            'password.min' => 'Le mot de passe doit contenir au moins 10 caractères.',
            'password.letters' => 'Le mot de passe doit contenir des lettres.',
            'password.mixed' => 'Le mot de passe doit contenir une majuscule et une minuscule.',
            'password.numbers' => 'Le mot de passe doit contenir un chiffre.',
        ]);
        $user->forceFill(['password' => $request->input('password'), 'password_set_at' => now()])->save();

        // Other sessions opened with the old password are closed; this one stays.
        $courant = $user->currentAccessToken();
        $courantId = $courant instanceof \Laravel\Sanctum\PersonalAccessToken ? $courant->getKey() : null;
        $user->tokens()->when($courantId, fn ($q, $id) => $q->whereKeyNot($id))->delete();

        return response()->json(['message' => 'Mot de passe modifié. Vos autres sessions ont été fermées.']);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        $user = User::where('email', Str::lower($request->input('email')))->first();

        // Un compte jamais activé reçoit une nouvelle invitation plutôt qu'un lien de réinitialisation.
        if ($user && $user->is_active) {
            if ($user->hasPassword()) {
                Password::broker('users')->sendResetLink(['email' => $user->email]);
            } else {
                $user->envoyerInvitation();
            }
        }

        // Réponse identique dans tous les cas pour ne pas révéler les comptes existants.
        return response()->json([
            'message' => 'Si un compte correspond à cette adresse, un e-mail vient de vous être envoyé.',
        ]);
    }

    /**
     * Vérifie un lien reçu par email avant d'afficher le formulaire.
     */
    public function checkToken(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', Str::lower($data['email']))->first();
        $broker = $user && ! $user->hasPassword() ? 'invitations' : 'users';
        $valide = $user && $user->is_active && Password::broker($broker)->tokenExists($user, $data['token']);

        return response()->json([
            'valide' => (bool) $valide,
            'name' => $valide ? $user->name : null,
            'type' => $broker === 'invitations' ? 'invitation' : 'reinitialisation',
        ]);
    }

    /**
     * Création du mot de passe (invitation) ou réinitialisation.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        $email = Str::lower($request->input('email'));
        $user = User::where('email', $email)->first();
        $broker = $user && ! $user->hasPassword() ? 'invitations' : 'users';

        $status = Password::broker($broker)->reset(
            [
                'email' => $email,
                'password' => $request->input('password'),
                'password_confirmation' => $request->input('password_confirmation'),
                'token' => $request->input('token'),
            ],
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => $password,
                    'password_set_at' => $user->password_set_at ?? now(),
                    'email_verified_at' => $user->email_verified_at ?? now(),
                    'remember_token' => Str::random(60),
                ])->save();

                // Ferme les autres sessions ouvertes.
                $user->tokens()->delete();

                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'token' => 'Ce lien n’est plus valide. Demandez un nouveau lien.',
            ]);
        }

        return response()->json([
            'message' => $broker === 'invitations'
                ? 'Votre compte est activé. Vous pouvez vous connecter.'
                : 'Votre mot de passe a été modifié. Vous pouvez vous connecter.',
        ]);
    }
}
