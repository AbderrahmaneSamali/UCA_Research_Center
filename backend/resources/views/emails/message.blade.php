@php
    /*
     * Portal email, HTML part. Tables and inline styles so that Gmail, Outlook
     * and Apple Mail render it alike. Colours and type follow the website:
     * paper #faf7f2, surface #fffdfa, ink #231b16, deep clay #7a4536.
     */
    $logoPath = resource_path('mail/uca-logo.png');
    $logo = isset($message)
        ? $message->embed($logoPath)
        : 'data:image/png;base64,'.base64_encode((string) file_get_contents($logoPath));
    $site = config('centres.frontend_url');
    $serif = "'Newsreader','Iowan Old Style',Georgia,'Times New Roman',serif";
    $sans = "'Instrument Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
    $apercu = collect($introLines ?? [])->map(fn ($l) => strip_tags((string) $l))->first();
@endphp
<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>{{ $subject ?? config('app.name') }}</title>
<style>
    @media only screen and (max-width: 620px) {
        .uca-pad { padding-left: 24px !important; padding-right: 24px !important; }
        .uca-title { font-size: 25px !important; }
        .uca-button a { display: block !important; text-align: center !important; }
    }
    a { color: #7a4536; }
</style>
</head>
<body style="margin:0; padding:0; background-color:#faf7f2; -webkit-text-size-adjust:100%;">
@if ($apercu)
<div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#faf7f2;">{{ $apercu }}</div>
@endif
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#faf7f2;">
<tr>
<td align="center" style="padding:32px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        {{-- Card --}}
        <tr>
        <td style="background-color:#fffdfa; border:1px solid #e6ded3; border-radius:14px; overflow:hidden;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr><td style="height:4px; line-height:4px; font-size:0; background-color:#7a4536; border-radius:14px 14px 0 0;">&nbsp;</td></tr>

                {{-- Brand --}}
                <tr>
                <td class="uca-pad" style="padding:24px 40px; border-bottom:1px solid #e6ded3;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                        <td style="padding-right:14px; vertical-align:middle;">
                            <a href="{{ $site }}" style="text-decoration:none;">
                                <img src="{{ $logo }}" width="45" height="56" alt="Université Cadi Ayyad" style="display:block; width:45px; height:56px; border:0;">
                            </a>
                        </td>
                        <td style="vertical-align:middle; font-family:{!! $sans !!};">
                            <div style="font-size:15px; line-height:20px; font-weight:600; color:#231b16;">Centres thématiques de recherche</div>
                            <div style="font-size:13px; line-height:18px; color:#645549;">Université Cadi Ayyad · Marrakech</div>
                        </td>
                        </tr>
                    </table>
                </td>
                </tr>

                {{-- Body --}}
                <tr>
                <td class="uca-pad" style="padding:36px 40px 8px; font-family:{!! $sans !!}; color:#3d322b;">
                    @if (! empty($eyebrow))
                    <p style="margin:0 0 10px; font-size:12px; line-height:16px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:#8a4c3e;">{{ $eyebrow }}</p>
                    @endif

                    @if (! empty($greeting))
                    <h1 class="uca-title" style="margin:0 0 20px; font-family:{!! $serif !!}; font-size:28px; line-height:1.2; font-weight:500; color:#231b16;">{{ $greeting }}</h1>
                    @endif

                    @foreach ($introLines as $line)
                    <p style="margin:0 0 16px; font-size:16px; line-height:1.6; color:#3d322b;">{{ $line }}</p>
                    @endforeach

                    @if (! empty($encadre))
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
                        <tr>
                        <td style="background-color:#f4efe7; border-left:3px solid #7a4536; border-radius:0 10px 10px 0; padding:16px 20px;">
                            <p style="margin:0 0 6px; font-size:12px; line-height:16px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:#645549;">{{ $encadre['titre'] }}</p>
                            @foreach ($encadre['elements'] as $element)
                            <p style="margin:{{ $loop->first ? '0' : '8px' }} 0 0; font-family:{!! $serif !!}; font-size:19px; line-height:1.35; color:#231b16;">{{ $element }}</p>
                            @endforeach
                        </td>
                        </tr>
                    </table>
                    @endif

                    @if (! empty($identifiants))
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px; border:1px solid #d2c4b3; border-radius:10px;">
                        @foreach ($identifiants as $libelle => $valeur)
                        <tr>
                        <td style="padding:14px 20px;{{ $loop->first ? '' : ' border-top:1px solid #e6ded3;' }}">
                            <p style="margin:0 0 4px; font-size:12px; line-height:16px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:#645549;">{{ $libelle }}</p>
                            <p style="margin:0; font-family:Consolas,'SF Mono',Menlo,'Courier New',monospace; font-size:18px; line-height:1.4; letter-spacing:0.04em; color:#231b16; word-break:break-all;">{{ $valeur }}</p>
                        </td>
                        </tr>
                        @endforeach
                    </table>
                    @endif

                    @isset($actionText)
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="uca-button" style="margin:8px 0 28px;">
                        <tr>
                        <td style="border-radius:10px; background-color:#7a4536;">
                            <a href="{{ $actionUrl }}" target="_blank" rel="noopener" style="display:inline-block; padding:14px 26px; font-family:{!! $sans !!}; font-size:15px; line-height:20px; font-weight:600; color:#fffdfa; text-decoration:none; border-radius:10px;">{{ $actionText }}&nbsp;&rarr;</a>
                        </td>
                        </tr>
                    </table>
                    @endisset

                    @foreach ($outroLines as $line)
                    <p style="margin:0 0 14px; font-size:15px; line-height:1.6; color:#3d322b;">{{ $line }}</p>
                    @endforeach

                    <p style="margin:24px 0 0; font-size:15px; line-height:1.6; color:#3d322b;">Cordialement,</p>
                    <p style="margin:2px 0 0; font-size:15px; line-height:1.6; font-weight:600; color:#231b16;">{{ $salutation ?? 'Université Cadi Ayyad' }}</p>
                </td>
                </tr>

                @isset($actionText)
                {{-- Link fallback --}}
                <tr>
                <td class="uca-pad" style="padding:24px 40px 32px; font-family:{!! $sans !!};">
                    <p style="margin:0; padding-top:20px; border-top:1px solid #e6ded3; font-size:13px; line-height:1.55; color:#645549;">
                        Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur&nbsp;:<br>
                        <a href="{{ $actionUrl }}" style="color:#7a4536; word-break:break-all;">{{ $displayableActionUrl }}</a>
                    </p>
                </td>
                </tr>
                @else
                <tr><td style="height:32px; line-height:32px; font-size:0;">&nbsp;</td></tr>
                @endisset
            </table>
        </td>
        </tr>

        {{-- Footer --}}
        <tr>
        <td align="center" style="padding:24px 24px 0; font-family:{!! $sans !!}; font-size:12px; line-height:1.6; color:#645549;">
            <a href="{{ $site }}" style="color:#645549; text-decoration:underline;">Portail des centres thématiques de recherche</a> — Université Cadi Ayyad, Marrakech<br>
            Ce message a été envoyé automatiquement. Les réponses à cette adresse ne sont pas lues.
        </td>
        </tr>
    </table>
</td>
</tr>
</table>
</body>
</html>
