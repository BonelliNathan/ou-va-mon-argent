import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPTIONS_POSTHOG, creerSuivi, nettoyerEvenement, sansRequete, estVisiteExclue, suivreCta, suivreTerme, track, suiviForce, hoteAnalytics, type Proprietes } from './analytics.ts';

function suiviEspion(actif: boolean) {
  const envois: [string, Proprietes][] = [];
  const suivi = creerSuivi({ actif: () => actif, envoyer: (e, p) => envois.push([e, p]) });
  return { suivi, envois };
}

test('track() ne fait rien hors production (le test tourne hors production)', () => {
  assert.doesNotThrow(() => { track('mode_switched', { to: 'detaille' }); suivreCta('x'); suivreTerme('LFI'); });
});

test('hors production : aucun envoi', () => {
  const { suivi, envois } = suiviEspion(false);
  suivi.track('theme_toggled', { to: 'dark' });
  suivi.trackUneFois('a', 'section_viewed');
  assert.deepEqual(envois, []);
});

test('en production : un appel = un envoi, avec le contexte commun', () => {
  const { suivi, envois } = suiviEspion(true);
  suivi.definirContexte({ page: 'deputes', mode: 'simple' });
  suivi.track('theme_toggled', { to: 'dark' });
  assert.deepEqual(envois, [['theme_toggled', { page: 'deputes', mode: 'simple', to: 'dark' }]]);
});

test('les propriétés de l’appel l’emportent sur le contexte', () => {
  const { suivi, envois } = suiviEspion(true);
  suivi.definirContexte({ page: 'deputes' });
  suivi.track('x', { page: 'autre' });
  assert.equal(envois[0][1].page, 'autre');
});

test('trackUneFois : une seule fois par clé et par session', () => {
  const { suivi, envois } = suiviEspion(true);
  suivi.trackUneFois('s:a', 'section_viewed', { section_id: 'a' });
  suivi.trackUneFois('s:a', 'section_viewed', { section_id: 'a' });
  suivi.trackUneFois('s:b', 'section_viewed', { section_id: 'b' });
  assert.equal(envois.length, 2);
});

test('le CTA interne porte la page de départ du contexte', () => {
  const { suivi, envois } = suiviEspion(true);
  suivi.definirContexte({ page: 'niches' });
  suivi.track('outbound_internal_cta_clicked', { cta: 'c', from_page: suivi.page() });
  assert.equal(envois[0][1].from_page, 'niches');
});

test('init PostHog : sans cookie, sans autocapture, sans enregistrement de session', () => {
  assert.equal(OPTIONS_POSTHOG.persistence, 'memory');
  assert.equal(OPTIONS_POSTHOG.autocapture, false);
  assert.equal(OPTIONS_POSTHOG.capture_pageview, false);
  assert.equal(OPTIONS_POSTHOG.capture_pageleave, true);
  assert.equal(OPTIONS_POSTHOG.disable_session_recording, true);
  assert.equal(OPTIONS_POSTHOG.api_host, 'https://eu.i.posthog.com');
});

test('les paramètres d’adresse (réponses du simulateur) ne partent jamais', () => {
  assert.equal(sansRequete('https://exemple.fr/mon-argent/?rev=2400&impot=1234#missions'), 'https://exemple.fr/mon-argent/#missions');
  assert.equal(sansRequete('pas une adresse'), 'pas une adresse');
  const evenement = { properties: { $current_url: 'https://exemple.fr/?impot=999', $referrer: '$direct', depth: 50 }, $set_once: { $initial_current_url: 'https://exemple.fr/?rev=1' } };
  const propre = nettoyerEvenement(evenement);
  assert.equal(propre.properties.$current_url, 'https://exemple.fr/');
  assert.equal(propre.properties.$referrer, '$direct');
  assert.equal(propre.properties.depth, 50);
  assert.equal(propre.$set_once.$initial_current_url, 'https://exemple.fr/');
  assert.equal(nettoyerEvenement(null), null);
});

test('les visites automatisées ou locales ne sont pas comptées', () => {
  const site = { webdriver: false, recherche: '', hote: 'ou-va-mon-argent.fr' };
  assert.equal(estVisiteExclue(site), false);
  assert.equal(estVisiteExclue({ ...site, webdriver: true }), true);
  assert.equal(estVisiteExclue({ ...site, recherche: '?no_track' }), true);
  assert.equal(estVisiteExclue({ ...site, recherche: '?impot=1200&no_track=1' }), true);
  assert.equal(estVisiteExclue({ ...site, hote: 'localhost' }), true);
  assert.equal(estVisiteExclue({ ...site, hote: '127.0.0.1' }), true);
});

test('build de mesure : forcer lève l’exclusion, sans forcer elle reste', () => {
  const robot = { webdriver: true, recherche: '?no_track', hote: 'localhost' };
  assert.equal(estVisiteExclue(robot), true);
  assert.equal(estVisiteExclue({ ...robot, forcer: false }), true);
  assert.equal(estVisiteExclue({ ...robot, forcer: true }), false);
});

test('le suivi forcé et le serveur de réception sont inactifs hors build de mesure', () => {
  assert.equal(suiviForce(), false);
  assert.equal(hoteAnalytics(), 'https://eu.i.posthog.com');
});
