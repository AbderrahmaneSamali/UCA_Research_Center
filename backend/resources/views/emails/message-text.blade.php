{{-- Portal email, plain-text part. Output is not HTML, so nothing is escaped. --}}
@if (! empty($greeting))
{!! $greeting !!}

@endif
@foreach ($introLines as $line)
{!! strip_tags((string) $line) !!}

@endforeach
@if (! empty($encadre))
{!! mb_strtoupper($encadre['titre']) !!}
@foreach ($encadre['elements'] as $element)
- {!! $element !!}
@endforeach

@endif
@if (! empty($identifiants))
@foreach ($identifiants as $libelle => $valeur)
{!! $libelle !!} : {!! $valeur !!}
@endforeach

@endif
@isset($actionText)
{!! $actionText !!} :
{!! $actionUrl !!}

@endisset
@foreach ($outroLines as $line)
{!! strip_tags((string) $line) !!}

@endforeach
Cordialement,
{!! $salutation ?? 'Université Cadi Ayyad' !!}

--
Portail des centres thématiques de recherche — Université Cadi Ayyad, Marrakech
{!! config('centres.frontend_url') !!}
Ce message a été envoyé automatiquement. Les réponses à cette adresse ne sont pas lues.
