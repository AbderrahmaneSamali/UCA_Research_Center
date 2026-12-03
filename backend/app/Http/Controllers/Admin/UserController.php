<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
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
     * Création d'un compte : aucun mot de passe n'est saisi par l'admin,
     * la personne reçoit un email pour créer le sien.
     */
    public function store(Request $request): JsonResponse
    {
        $request->merge(['email' => Str::lower((string) $request->input('email'))]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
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
            if ($data['role'] === User::ROLE_RESPONSABLE) {
                $user->centres()->sync($data['centre_ids'] ?? []);
            }

            return $user;
        });

        $user->envoyerInvitation();

        return response()->json([
            'message' => 'Compte créé. Un e-mail d’invitation a été envoyé à '.$user->email.'.',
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
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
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

        if (array_key_exists('centre_ids', $data)) {
            $user->centres()->sync($user->isResponsable() ? ($data['centre_ids'] ?? []) : []);
        }

        if (($data['is_active'] ?? true) === false) {
            $user->tokens()->delete();
        }

        return response()->json([
            'message' => 'Compte mis à jour.',
            'data' => UserPayload::make($user->fresh()),
        ]);
    }

    public function resendInvitation(User $user): JsonResponse
    {
        if (! $user->is_active) {
            return response()->json(['message' => 'Ce compte est désactivé.'], 422);
        }
        if ($user->hasPassword()) {
            return response()->json(['message' => 'Ce compte est déjà activé. La personne peut utiliser « Mot de passe oublié ».'], 422);
        }

        $user->envoyerInvitation();

        return response()->json([
            'message' => 'Invitation renvoyée à '.$user->email.'.',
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
