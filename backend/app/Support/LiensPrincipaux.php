<?php

namespace App\Support;

/**
 * The portal's main pages, listed on the admin « Liens » page from the start
 * and restored by « Rétablir les liens principaux ».
 */
final class LiensPrincipaux
{
    /** @var list<array{rubrique: string, libelle: string, url: string, description: string}> */
    public const LISTE = [
        ['rubrique' => 'Authentification', 'libelle' => 'Connexion', 'url' => '/connexion',
            'description' => 'Page de connexion des administrateurs et des responsables de centre.'],
        ['rubrique' => 'Authentification', 'libelle' => 'Mot de passe oublié', 'url' => '/mot-de-passe-oublie',
            'description' => 'Recevoir par e-mail un lien pour choisir un nouveau mot de passe.'],
        ['rubrique' => 'Authentification', 'libelle' => 'Mon compte', 'url' => '/mon-compte',
            'description' => 'Informations du compte connecté et changement de mot de passe.'],

        ['rubrique' => 'Site public', 'libelle' => 'Accueil', 'url' => '/',
            'description' => 'Page d’accueil du portail des centres thématiques.'],
        ['rubrique' => 'Site public', 'libelle' => 'Présentation, objectifs et missions', 'url' => '/presentation',
            'description' => 'Présentation des centres thématiques, de leurs objectifs et de leurs missions.'],
        ['rubrique' => 'Site public', 'libelle' => 'Centres de recherche', 'url' => '/centres',
            'description' => 'Liste publique des centres thématiques de recherche.'],
        ['rubrique' => 'Site public', 'libelle' => 'Actualités', 'url' => '/actualites',
            'description' => 'Annonces publiées par les centres.'],
        ['rubrique' => 'Site public', 'libelle' => 'Version anglaise', 'url' => '/?lang=en',
            'description' => 'Le site public, ouvert directement en anglais.'],

        ['rubrique' => 'Administration', 'libelle' => 'Tableau de bord', 'url' => '/admin',
            'description' => 'Vue d’ensemble des centres, des comptes et des dossiers à examiner.'],
        ['rubrique' => 'Administration', 'libelle' => 'Centres', 'url' => '/admin/centres',
            'description' => 'Créer les centres, désigner leurs responsables, valider les dossiers.'],
        ['rubrique' => 'Administration', 'libelle' => 'Comptes', 'url' => '/admin/comptes',
            'description' => 'Créer les comptes et envoyer les identifiants.'],
        ['rubrique' => 'Administration', 'libelle' => 'Annonces', 'url' => '/admin/annonces',
            'description' => 'Modérer les annonces de tous les centres.'],

        ['rubrique' => 'Espace responsable', 'libelle' => 'Mes centres', 'url' => '/espace-centre',
            'description' => 'Espace où chaque responsable complète la fiche de son centre.'],
    ];

    /** @return list<string> */
    public static function urls(): array
    {
        return array_column(self::LISTE, 'url');
    }
}
