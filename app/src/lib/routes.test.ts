import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import niches from '../data/niches.json' with { type: 'json' };
import { NOT_FOUND, ROUTES, faqJsonLd, indexable, jsonLd, nettoyerReponse } from '../routes.ts';

const SITE_URL = 'https://ou-va-mon-argent.fr';

describe('description SEO de /niches-fiscales/', () => {
  it('tire le montant et l’année des données des niches', () => {
    const route = ROUTES.find((r) => r.path === '/niches-fiscales/');
    const annee = niches.meta.annee.match(/\d{4}/)?.[0];
    assert.ok(route);
    assert.ok(route.description.includes(`environ ${Math.round(niches.total_meur / 1000)} Md€ de recettes en ${annee}`), route.description);
  });
});

describe('garde-fous SEO et données structurées des routes', () => {
  it('respecte les longueurs de title (<= 60) et description (120..165) et leur unicité', () => {
    const titles = new Set<string>();
    const descs = new Set<string>();
    for (const r of [...ROUTES, NOT_FOUND]) {
      assert.ok(r.title.length <= 60, `${r.path} title trop long (${r.title.length}) : ${r.title}`);
      assert.ok(!titles.has(r.title), `title en double : ${r.title}`);
      titles.add(r.title);
      if (r !== NOT_FOUND) {
        assert.ok(r.description.length >= 120 && r.description.length <= 165, `${r.path} description hors gabarit (${r.description.length}) : ${r.description}`);
        assert.ok(!descs.has(r.description), `description en double : ${r.description}`);
        descs.add(r.description);
      }
    }
  });

  it('génère WebSite, BreadcrumbList, WebApplication et Dataset sur les pages attendues', () => {
    for (const r of ROUTES.filter(indexable)) {
      const blocks = jsonLd(r, SITE_URL) as Array<{ '@type': string }>;
      const types = blocks.map((b) => b['@type']);
      assert.ok(types.includes('WebSite'), `${r.path} manque WebSite`);
      assert.ok(types.includes('BreadcrumbList'), `${r.path} manque BreadcrumbList`);
      if (r.page === 'argent' || r.page === 'retraites') {
        assert.ok(types.includes('WebApplication'), `${r.path} manque WebApplication`);
      }
      if (['recap', 'niches', 'retraites', 'deputes', 'eurodeputes', 'europe', 'aide', 'marches', 'prix', 'argent'].includes(r.page)) {
        assert.ok(types.includes('Dataset'), `${r.path} manque Dataset`);
      }
    }
  });

  it('nomme chaque élément du fil d’Ariane et la page qu’il désigne', () => {
    type Element = { name?: string; item?: { '@id'?: string; name?: string } };
    for (const r of ROUTES) {
      const fil = (jsonLd(r, SITE_URL) as Array<{ '@type': string; itemListElement?: Element[] }>)
        .find((b) => b['@type'] === 'BreadcrumbList');
      for (const e of fil?.itemListElement ?? []) {
        assert.ok(e.name && e.item?.name && e.item['@id'], `${r.path} : élément du fil d’Ariane sans nom`);
      }
    }
  });

  it('retire « Retour en haut » du texte des réponses du JSON-LD FAQPage', () => {
    assert.equal(nettoyerReponse('Une réponse. Retour en haut'), 'Une réponse.');
    const faq = faqJsonLd([{ question: 'Q ?', answer: 'Texte.  Retour en haut' }]) as { mainEntity: Array<{ acceptedAnswer: { text: string } }> };
    assert.equal(faq.mainEntity[0].acceptedAnswer.text, 'Texte.');
  });

  it('déclare les trois pages guides, indexables et avec un titre en question', () => {
    for (const chemin of ['/ou-vont-mes-impots/', '/dette-publique/', '/a-quoi-sert-la-tva/']) {
      const r = ROUTES.find((x) => x.path === chemin);
      assert.ok(r && indexable(r), chemin);
      assert.match(r.title, /\?/, `${chemin} : titre sans question`);
    }
  });

  it('construit un bloc FAQPage valide', () => {
    const faq = faqJsonLd([{ question: 'Q ?', answer: 'R.' }]) as { '@type': string; mainEntity: unknown[] };
    assert.equal(faq['@type'], 'FAQPage');
    assert.equal(faq.mainEntity.length, 1);
  });
});
