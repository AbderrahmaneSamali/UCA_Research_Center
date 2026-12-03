<?php

namespace App\Models;

use App\Notifications\InvitationNotification;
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
