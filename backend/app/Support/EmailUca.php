<?php

namespace App\Support;

use Closure;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Mime\Address;

/**
 * The portal only deals with university addresses: accounts must use one,
 * and the mailer refuses to send anywhere else.
 */
class EmailUca
{
    public static function domaine(): string
    {
        return strtolower((string) config('centres.domaine_email'));
    }

    public static function accepte(?string $email): bool
    {
        return str_ends_with(strtolower(trim((string) $email)), '@'.self::domaine());
    }

    /** Validation rule for the e-mail field of an account. */
    public static function regle(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if (! self::accepte(is_string($value) ? $value : null)) {
                $fail('Utilisez une adresse de l’Université se terminant par @'.self::domaine().'.');
            }
        };
    }

    /**
     * MessageSending listener: returning false cancels the message when any
     * recipient is outside the university domain.
     */
    public static function filtrerEnvoi(MessageSending $event): ?bool
    {
        $email = $event->message;
        $destinataires = array_merge($email->getTo(), $email->getCc(), $email->getBcc());
        $refuses = array_values(array_filter(
            array_map(fn (Address $a) => $a->getAddress(), $destinataires),
            fn (string $adresse) => ! self::accepte($adresse),
        ));

        if ($refuses === []) {
            return null;
        }

        Log::warning('E-mail non envoyé : destinataire hors du domaine @'.self::domaine().'.', [
            'objet' => $email->getSubject(),
            'destinataires' => $refuses,
        ]);

        return false;
    }
}
