<?php

namespace App\Notifications\Messages;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Email in the portal's own design: UCA logo, the site's colours and type,
 * one call to action. Notifications build it like a MailMessage (greeting,
 * line, action, salutation) and may add an eyebrow and a highlighted list.
 */
class MessageUca extends MailMessage
{
    public function __construct()
    {
        $this->view(['html' => 'emails.message', 'text' => 'emails.message-text']);
    }

    /** Short label above the greeting, e.g. « Nouveau centre ». */
    public function eyebrow(string $texte): static
    {
        $this->viewData['eyebrow'] = $texte;

        return $this;
    }

    /**
     * A highlighted box under the introduction, such as the centres a manager
     * now runs. Empty items are dropped; nothing shows when none are left.
     *
     * @param  iterable<string>  $elements
     */
    public function encadre(string $titre, iterable $elements): static
    {
        $elements = collect($elements)->map(fn ($e) => trim((string) $e))->filter()->values()->all();
        if ($elements !== []) {
            $this->viewData['encadre'] = ['titre' => $titre, 'elements' => $elements];
        }

        return $this;
    }

    /**
     * Login details shown in a framed block, values in a fixed-width font so
     * that each character of a password can be read without doubt.
     *
     * @param  array<string, string>  $paires  label => value
     */
    public function identifiants(array $paires): static
    {
        $this->viewData['identifiants'] = $paires;

        return $this;
    }
}
