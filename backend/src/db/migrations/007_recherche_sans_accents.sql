-- Normalise un texte pour la recherche : minuscules, sans accents ni ligatures (sans dépendre de l'extension unaccent).
CREATE FUNCTION sans_accents(texte TEXT) RETURNS TEXT AS $$
  SELECT translate(
    replace(replace(lower(texte), 'œ', 'oe'), 'æ', 'ae'),
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ’',
    'aaaaaaceeeeiiiinooooouuuuyy'''
  );
$$ LANGUAGE sql IMMUTABLE PARALLEL SAFE;
