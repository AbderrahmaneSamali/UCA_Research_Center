<?php

namespace Tests\Unit;

use App\Support\Duree;
use PHPUnit\Framework\TestCase;

class DureeTest extends TestCase
{
    public function test_les_durees_courtes_restent_en_minutes(): void
    {
        $this->assertSame('1 minute', Duree::lisible(1));
        $this->assertSame('60 minutes', Duree::lisible(60));
        $this->assertSame('90 minutes', Duree::lisible(90));
    }

    public function test_les_durees_longues_passent_en_heures_puis_en_jours(): void
    {
        $this->assertSame('2 heures', Duree::lisible(120));
        $this->assertSame('24 heures', Duree::lisible(1440));
        $this->assertSame('2 jours', Duree::lisible(2880));
        $this->assertSame('60 heures', Duree::lisible(3600));
    }

    public function test_une_duree_nulle_ne_produit_pas_de_texte_absurde(): void
    {
        $this->assertSame('1 minute', Duree::lisible(0));
    }
}
