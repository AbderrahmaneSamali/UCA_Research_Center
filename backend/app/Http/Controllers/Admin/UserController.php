<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\EmailUca;
use App\Support\UserPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'role' => ['nullable', Rule::in(['admin', 'responsable'])],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $query = User::with('centres')->orderBy('name');
        if ($role = $request->input('role')) {
            $query->where('role', $role);
        }
        if ($q = $request->input('q')) {
            $query->where(fn ($w) => $w->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%"));
        }

        return response()->json([
            'data' => $query->get()->map(fn (User $u) => UserPayload::make($u))->values(),
        ]);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json(['data' => UserPayload::make($user)]);
    }

    /**
     * Création d'un compte : aucun mot de passe n'est saisi par l'admin, un
     * mot de passe sûr est généré et envoyé à la personne avec son adresse.
     */
    public function store(Request $request): JsonResponse
    {
        $request->merge(['email' => Str::lower((string) $request->input('email'))]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', EmailUca::regle(), 'unique:users,email'],
            'telephone' => ['nullable', 'string', 'max:40'],
            'role' => ['required', Rule::in(['admin', 'responsable'])],
            'centre_ids' => ['nullable', 'array'],
            'centre_ids.*' => ['integer', 'exists:centres,id'],
        ]);

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'telephone' => $data['telephone'] ?? null,
                'role' => $data['role'],
                'is_active' => true,
            ]);
            // An administrator may also be the manager of one or more centres.
            $user->centres()->sync($data['centre_ids'] ?? []);

            return $user;
        });

        try {
            $user->envoyerAcces();
            $message = 'Compte créé. Les identifiants ont été envoyés à '.$user->email.'.';
        } catch (\Throwable $e) {
            report($e);
            $message = 'Compte créé, mais l’e-mail contenant les identifiants n’a pas pu être envoyé. Réessayez avec « Envoyer les identifiants ».';
        }

        return response()->json([
            'message' => $message,
            'data' => UserPayload::make($user->fresh()),
        ], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        if ($request->has('email')) {
            $request->merge(['email' => Str::lower((string) $request->input('email'))]);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', EmailUca::regle(), Rule::unique('users', 'email')->ignore($user->id)],
            'telephone' => ['nullable', 'string', 'max:40'],
            'role' => ['sometimes', 'required', Rule::in(['admin', 'responsable'])],
            'is_active' => ['sometimes', 'boolean'],
            'centre_ids' => ['nullable', 'array'],
            'centre_ids.*' => ['integer', 'exists:centres,id'],
        ]);

        if ($user->is($request->user()) && (($data['is_active'] ?? true) === false || ($data['role'] ?? 'admin') !== 'admin')) {
            return response()->json(['message' => 'Vous ne pouvez pas retirer vos propres droits d’administrateur.'], 422);
        }

        $user->update(collect($data)->except('centre_ids')->all());

        $attaches = [];
        if (array_key_exists('centre_ids', $data)) {
            $attaches = $user->centres()->sync($data['centre_ids'] ?? [])['attached'];
        }

        if (($data['is_active'] ?? true) === false) {
            $user->tokens()->delete();
        }

        $envoye = $user->notifierAffectation($attaches);

        return response()->json([
            'message' => $envoye
                ? 'Compte mis à jour.'
                : 'Compte mis à jour, mais l’e-mail prévenant la personne de ses nouveaux centres n’a pas pu être envoyé.',
            'data' => UserPayload::make($user->fresh()),
        ]);
    }

    /**
     * Envoie ses identifiants à un compte qui n'a pas encore de mot de passe
     * (par exemple si l'e-mail de création n'est pas parti). Un mot de passe
     * déjà généré n'est jamais remplacé ici.
     */
    public function envoyerAcces(User $user): JsonResponse
    {
        if (! $user->is_active) {
            return response()->json(['message' => 'Ce compte est désactivé.'], 422);
        }
        if ($user->hasPassword()) {
            return response()->json([
                'message' => 'Ce compte a déjà un mot de passe. La personne peut le changer depuis « Mon compte » ou avec « Mot de passe oublié ».',
            ], 422);
        }

        try {
            $user->envoyerAcces();
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['message' => 'L’e-mail n’a pas pu être envoyé. Réessayez dans quelques instants.'], 502);
        }

        return response()->json([
            'message' => 'Identifiants envoyés à '.$user->email.'.',
            'data' => UserPayload::make($user->fresh()),
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($user->is($request->user())) {
            return response()->json(['message' => 'Vous ne pouvez pas supprimer votre propre compte.'], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'Compte supprimé.']);
    }
}
