<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Support\CentreSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AnnoncePublicController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'type' => ['nullable', Rule::in(array_keys(Annonce::TYPES))],
            'centre' => ['nullable', 'string'],
            'q' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = Annonce::visibles()
            ->with('centre')
            ->whereHas('centre', fn ($q) => $q->publies())
            ->orderByDesc('publie_at');

        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }
        if ($slug = $request->input('centre')) {
            $query->whereHas('centre', fn ($q) => $q->where('slug', $slug));
        }
        if ($q = $request->input('q')) {
            $query->where(fn ($w) => $w->where('titre', 'like', "%{$q}%")->orWhere('resume', 'like', "%{$q}%"));
        }

        $page = $query->paginate((int) $request->input('per_page', 12));

        return response()->json([
            'data' => collect($page->items())->map(fn (Annonce $a) => CentreSerializer::annonce($a))->values(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
            'types' => Annonce::TYPES,
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $annonce = Annonce::visibles()->with('centre')->where('slug', $slug)
            ->whereHas('centre', fn ($q) => $q->publies())
            ->firstOrFail();

        return response()->json(['data' => CentreSerializer::annonce($annonce)]);
    }
}
