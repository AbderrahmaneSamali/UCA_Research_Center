<?php

namespace App\Support;

/**
 * Passwords generated for new accounts and sent by e-mail.
 *
 * 16 characters drawn with random_int from 55 symbols (about 92 bits), shown
 * in four groups of four: « h7Kq-mR4x-T9vb-Zp2w ». Look-alike characters
 * (0/O, 1/l/I) are left out so the password can be typed from the e-mail.
 * Always holds a lower-case letter, an upper-case letter and a digit, as the
 * password rules require.
 */
class MotDePasse
{
    private const MINUSCULES = 'abcdefghjkmnpqrstuvwxyz';
    private const MAJUSCULES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    private const CHIFFRES = '23456789';

    public static function generer(): string
    {
        $alphabet = self::MINUSCULES.self::MAJUSCULES.self::CHIFFRES;

        do {
            $caracteres = '';
            for ($i = 0; $i < 16; $i++) {
                $caracteres .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            }
        } while (
            strpbrk($caracteres, self::MINUSCULES) === false
            || strpbrk($caracteres, self::MAJUSCULES) === false
            || strpbrk($caracteres, self::CHIFFRES) === false
        );

        return implode('-', str_split($caracteres, 4));
    }
}
