import { Bold, Heading2, Heading3, Italic, Link2, Link2Off, List, ListOrdered, Quote, Redo2, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Fenetre } from './composants.jsx';

/*
 * Éditeur d'article léger, sans dépendance : une zone contentEditable et une barre d'outils
 * (titre, sous-titre, gras, italique, listes, citation, lien). Il produit un HTML simple,
 * limité aux balises que le serveur accepte (le serveur nettoie de toute façon).
 */

const AUTORISES = new Set(['P', 'BR', 'H2', 'H3', 'STRONG', 'EM', 'U', 'S', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A', 'HR']);
const RENOMMER = { B: 'STRONG', I: 'EM', H1: 'H2', H4: 'H3', H5: 'H3', H6: 'H3', DIV: 'P', STRIKE: 'S', DEL: 'S' };
const IGNORER = new Set(['SCRIPT', 'STYLE', 'META', 'LINK', 'TITLE', 'IFRAME', 'OBJECT', 'EMBED', 'svg', 'IMG', 'VIDEO', 'AUDIO', 'TEMPLATE']);

// Choisit la balise propre correspondant à un élément (gras/italique écrits en style inclus).
function baliseDe(n) {
  const style = n.getAttribute('style') ?? '';
  if (n.tagName === 'B' && /font-weight:\s*(normal|400)/i.test(style)) return 'SPAN';
  if (n.tagName === 'SPAN') {
    if (/font-weight:\s*(bold|[6-9]00)/i.test(style)) return 'STRONG';
    if (/font-style:\s*italic/i.test(style)) return 'EM';
  }
  return RENOMMER[n.tagName] ?? n.tagName;
}

// Recopie récursivement les nœuds autorisés, sans attributs (sauf href des liens).
function copier(source, cible) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      cible.appendChild(document.createTextNode(n.textContent));
      return;
    }
    if (n.nodeType !== Node.ELEMENT_NODE || IGNORER.has(n.tagName)) return;
    const balise = baliseDe(n);
    if (!AUTORISES.has(balise)) {
      copier(n, cible);
      return;
    }
    if (balise === 'A') {
      const href = n.getAttribute('href') ?? '';
      if (!/^(https?:|mailto:|tel:|\/)/i.test(href)) {
        copier(n, cible);
        return;
      }
      const lien = document.createElement('a');
      lien.setAttribute('href', href);
      copier(n, lien);
      cible.appendChild(lien);
      return;
    }
    const el = document.createElement(balise);
    copier(n, el);
    // Un paragraphe dans un paragraphe (div imbriqués) est aplati.
    if (balise === 'P' && cible.tagName === 'P') {
      while (el.firstChild) cible.appendChild(el.firstChild);
      return;
    }
    cible.appendChild(el);
  });
}

// Nettoie un HTML (collé ou produit par l'éditeur) pour ne garder que la structure utile.
export function nettoyerHtml(html) {
  const doc = new DOMParser().parseFromString(`<body>${html ?? ''}</body>`, 'text/html');
  const sortie = document.createElement('div');
  copier(doc.body, sortie);
  // Les éléments de mise en forme vides (laissés par l'édition) sont retirés.
  sortie.querySelectorAll('strong, em, u, s, a, h2, h3, blockquote').forEach((el) => {
    if (!el.textContent.trim() && !el.querySelector('br')) el.remove();
  });
  return sortie.innerHTML.replace(/&nbsp;/g, ' ').trim();
}

// Indique si un HTML ne contient aucun texte.
export function estVide(html) {
  const div = document.createElement('div');
  div.innerHTML = html ?? '';
  return !div.textContent.replace(/ /g, ' ').trim();
}

// Transforme un texte brut collé en paragraphes HTML.
function texteEnHtml(texte) {
  const echapper = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return texte
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((bloc) => bloc.trim())
    .filter(Boolean)
    .map((bloc) => `<p>${echapper(bloc).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

// Bouton de la barre d'outils.
function Outil({ icone: Icone, libelle, actif, onClick, raccourci }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      aria-pressed={actif === undefined ? undefined : actif}
      aria-label={libelle}
      title={raccourci ? `${libelle} (${raccourci})` : libelle}
      className={`inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${actif ? 'bg-indigo-tint text-indigo' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'}`}
    >
      <Icone size={18} aria-hidden="true" />
    </button>
  );
}

// Fenêtre pour ajouter un lien sur le texte sélectionné.
function FenetreLien({ ouvert, avecTexte, onValider, onFermer }) {
  const [url, setUrl] = useState('');
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    if (ouvert) {
      setUrl('');
      setTexte('');
      setErreur('');
    }
  }, [ouvert]);

  // Vérifie l'adresse et insère le lien.
  function valider(event) {
    event.preventDefault();
    let adresse = url.trim();
    if (!adresse) return setErreur('Indique une adresse.');
    if (!/^(https?:|mailto:|tel:|\/)/i.test(adresse)) adresse = `https://${adresse}`;
    onValider(adresse, texte.trim());
  }

  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titre="Ajouter un lien" largeur="max-w-[480px]">
      <form onSubmit={valider} className="grid gap-4">
        <label className="champ">
          <span>Adresse du lien</span>
          <input className="saisie" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… ou /articles/…" autoFocus inputMode="url" />
          {erreur && <span className="text-[0.88rem] font-medium text-clay">{erreur}</span>}
        </label>
        {avecTexte && (
          <label className="champ">
            <span>Texte affiché</span>
            <input className="saisie" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Par exemple : la page d’aide" />
          </label>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-contour" onClick={onFermer}>
            Annuler
          </button>
          <button type="submit" className="btn btn-indigo">
            Ajouter le lien
          </button>
        </div>
      </form>
    </Fenetre>
  );
}

// Éditeur de texte riche. `initial` n'est lu qu'au montage (changer la `key` pour recharger).
export default function EditeurTexte({ initial = '', onChange, id, labelledBy, describedBy, invalide = false }) {
  const zone = useRef(null);
  const plage = useRef(null);
  const [etat, setEtat] = useState({});
  const [vide, setVide] = useState(estVide(initial));
  const [lien, setLien] = useState({ ouvert: false, avecTexte: false });

  useEffect(() => {
    if (!zone.current) return;
    zone.current.innerHTML = initial || '<p><br></p>';
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
      document.execCommand('styleWithCSS', false, false);
    } catch {
      /* navigateur sans prise en charge : sans conséquence */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Relit l'état des boutons (gras actif, titre…) selon la position du curseur.
  const lireEtat = useCallback(() => {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !zone.current?.contains(selection.anchorNode)) return;
    const bloc = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
    let noeud = selection.anchorNode;
    let dansLien = false;
    while (noeud && noeud !== zone.current) {
      if (noeud.nodeName === 'A') dansLien = true;
      noeud = noeud.parentNode;
    }
    setEtat({
      gras: document.queryCommandState('bold'),
      italique: document.queryCommandState('italic'),
      puces: document.queryCommandState('insertUnorderedList'),
      numeros: document.queryCommandState('insertOrderedList'),
      bloc,
      dansLien,
    });
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', lireEtat);
    return () => document.removeEventListener('selectionchange', lireEtat);
  }, [lireEtat]);

  // Prévient le formulaire que le contenu a changé.
  const signaler = useCallback(() => {
    const html = zone.current?.innerHTML ?? '';
    setVide(estVide(html));
    onChange?.(html);
  }, [onChange]);

  // Exécute une commande d'édition sur la sélection.
  function commande(nom, valeur) {
    zone.current?.focus();
    document.execCommand(nom, false, valeur);
    signaler();
    lireEtat();
  }

  // Bascule un type de bloc (titre, sous-titre, citation) ou revient au paragraphe.
  function bloc(balise) {
    commande('formatBlock', etat.bloc === balise ? '<p>' : `<${balise}>`);
  }

  // Ouvre la fenêtre de lien en mémorisant la sélection.
  function ouvrirLien() {
    const selection = window.getSelection();
    if (selection?.rangeCount && zone.current?.contains(selection.anchorNode)) plage.current = selection.getRangeAt(0).cloneRange();
    else plage.current = null;
    setLien({ ouvert: true, avecTexte: !plage.current || plage.current.collapsed });
  }

  // Insère le lien à l'endroit mémorisé.
  function insererLien(url, texte) {
    setLien({ ouvert: false, avecTexte: false });
    zone.current?.focus();
    const selection = window.getSelection();
    if (plage.current) {
      selection.removeAllRanges();
      selection.addRange(plage.current);
    }
    if (plage.current && !plage.current.collapsed) document.execCommand('createLink', false, url);
    else {
      const a = document.createElement('a');
      a.href = url;
      a.textContent = texte || url;
      document.execCommand('insertHTML', false, a.outerHTML);
    }
    signaler();
  }

  // Colle un contenu en le nettoyant (Word, Google Docs, pages web…).
  function coller(event) {
    event.preventDefault();
    const html = event.clipboardData.getData('text/html');
    const texte = event.clipboardData.getData('text/plain');
    const propre = html ? nettoyerHtml(html) : texteEnHtml(texte);
    if (propre) document.execCommand('insertHTML', false, propre);
    else if (texte) document.execCommand('insertText', false, texte);
    signaler();
  }

  // Raccourcis Ctrl+B / Ctrl+I / Ctrl+K dans la zone de texte.
  function touche(event) {
    if (!(event.ctrlKey || event.metaKey)) return;
    const k = event.key.toLowerCase();
    if (k === 'b') {
      event.preventDefault();
      commande('bold');
    } else if (k === 'i') {
      event.preventDefault();
      commande('italic');
    } else if (k === 'k') {
      event.preventDefault();
      ouvrirLien();
    }
  }

  return (
    <div className={`overflow-hidden rounded-(--radius-card) border bg-surface transition-colors focus-within:border-indigo ${invalide ? 'border-clay' : 'border-line'}`}>
      <div role="toolbar" aria-label="Mise en forme" aria-controls={id} className="sticky top-16 z-10 flex flex-wrap items-center gap-0.5 border-b border-line bg-surface/95 px-2 py-1.5 backdrop-blur">
        <Outil icone={Heading2} libelle="Titre" actif={etat.bloc === 'h2'} onClick={() => bloc('h2')} />
        <Outil icone={Heading3} libelle="Sous-titre" actif={etat.bloc === 'h3'} onClick={() => bloc('h3')} />
        <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
        <Outil icone={Bold} libelle="Gras" raccourci="Ctrl+B" actif={Boolean(etat.gras)} onClick={() => commande('bold')} />
        <Outil icone={Italic} libelle="Italique" raccourci="Ctrl+I" actif={Boolean(etat.italique)} onClick={() => commande('italic')} />
        <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
        <Outil icone={List} libelle="Liste à puces" actif={Boolean(etat.puces)} onClick={() => commande('insertUnorderedList')} />
        <Outil icone={ListOrdered} libelle="Liste numérotée" actif={Boolean(etat.numeros)} onClick={() => commande('insertOrderedList')} />
        <Outil icone={Quote} libelle="Citation" actif={etat.bloc === 'blockquote'} onClick={() => bloc('blockquote')} />
        {etat.dansLien ? (
          <Outil icone={Link2Off} libelle="Retirer le lien" onClick={() => commande('unlink')} />
        ) : (
          <Outil icone={Link2} libelle="Lien" raccourci="Ctrl+K" onClick={ouvrirLien} />
        )}
        <span className="ml-auto flex">
          <Outil icone={Undo2} libelle="Annuler la dernière modification" raccourci="Ctrl+Z" onClick={() => commande('undo')} />
          <Outil icone={Redo2} libelle="Rétablir" raccourci="Ctrl+Y" onClick={() => commande('redo')} />
        </span>
      </div>
      <div className="relative">
        {vide && (
          <p className="pointer-events-none absolute top-5 left-5 text-[1.08rem] text-ink-faint sm:left-7" aria-hidden="true">
            Commence à écrire ici… Tu peux aussi coller un texte depuis Word ou Google Docs.
          </p>
        )}
        <div
          ref={zone}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalide || undefined}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          lang="fr"
          onInput={signaler}
          onPaste={coller}
          onKeyDown={touche}
          onKeyUp={lireEtat}
          onMouseUp={lireEtat}
          className="texte-long min-h-[420px] max-w-none px-5 py-5 text-[1.08rem] outline-none focus:outline-none focus-visible:outline-none sm:px-7 [&_blockquote]:text-[1.35rem]"
        />
      </div>
      <FenetreLien ouvert={lien.ouvert} avecTexte={lien.avecTexte} onValider={insererLien} onFermer={() => setLien({ ouvert: false, avecTexte: false })} />
    </div>
  );
}
