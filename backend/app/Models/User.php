<?php

namespace App\Models;

use App\Notifications\AccesCompteNotification;
use App\Notifications\AffectationCentreNotification;
use App\Notifications\InvitationNotification;
use App\Support\MotDePasse;
use Illuminate\Support\Facades\DB;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Password;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_ADMIN = 'admin';
    public const ROLE_RESPONSABLE = 'responsable';

    protected $fillable = [
        'name',
        'email',
        'telephone',
        'role',
        'is_active',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'invitation_sent_at' => 'datetime',
            'password_set_at' => 'datetime',
            'last_login_at' => 'datetime',
            'is_active' => 'boolean',
            'password' => 'hashed',
        ];
    }

    public function centres(): BelongsToMany
    {
        return $this->belongsToMany(Centre::class)->withTimestamps();
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isResponsable(): bool
    {
        return $this->role === self::ROLE_RESPONSABLE;
    }

    public function hasPassword(): bool
    {
        return ! empty($this->password);
    }

    public function gereCentre(Centre $centre): bool
    {
        return $this->centres()->whereKey($centre->getKey())->exists();
    }

    /**
     * Crée un jeton (48 h) et envoie l'email « Créer votre mot de passe ».
     */
    public function envoyerInvitation(): void
    {
        $token = Password::broker('invitations')->createToken($this);
        $this->notify(new InvitationNotification($token));
        $this->forceFill(['invitation_sent_at' => now()])->save();
    }

    /**
     * Génère le mot de passe du compte, une seule fois, et l'envoie par e-mail
     * avec l'adresse de connexion. Un compte qui a déjà un mot de passe le
     * garde : la personne le change depuis « Mon compte » ou avec « Mot de
     * passe oublié ». Si l'e-mail ne part pas, rien n'est enregistré et
     * l'exception remonte.
     */
    public function envoyerAcces(): void
    {
        if ($this->hasPassword()) {
            throw new \LogicException('Ce compte a déjà un mot de passe.');
        }

        $motDePasse = MotDePasse::generer();

        DB::transaction(function () use ($motDePasse) {
            $this->forceFill([
                'password' => $motDePasse,
                'password_set_at' => now(),
                'invitation_sent_at' => now(),
            ])->save();
            $this->notify(new AccesCompteNotification($motDePasse));
        });
    }

    /**
     * Prévient le responsable des centres qui viennent de lui être confiés.
     * Un compte qui n'a pas encore de mot de passe reçoit à la place ses
     * identifiants, avec la liste de ses centres. Renvoie false si l'e-mail
     * n'a pas pu partir (l'erreur est journalisée) : l'affectation, elle, est
     * enregistrée.
     *
     * @param  array<int|string>  $centreIds
     */
    public function notifierAffectation(array $centreIds): bool
    {
        if ($centreIds === [] || ! $this->is_active) {
            return true;
        }

        try {
            if (! $this->hasPassword()) {
                $this->envoyerAcces();

                return true;
            }

            $centres = Centre::whereIn('id', $centreIds)->orderBy('nom')->get();
            if ($centres->isNotEmpty()) {
                $this->notify(new AffectationCentreNotification($centres));
            }

            return true;
        } catch (\Throwable $e) {
            report($e);

            return false;
        }
    }

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ResetPasswordNotification($token));
    }

    /**
     * Statut lisible du compte pour l'espace admin.
     */
    public function etatCompte(): string
    {
        if (! $this->is_active) {
            return 'desactive';
        }

        return $this->hasPassword() ? 'actif' : 'invitation_en_attente';
    }
}
