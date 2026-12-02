# UE 2.8 — Processus obstructifs

Application de révision pour les étudiants en soins infirmiers.
Tout le contenu vient des fiches écrites pour la promotion 2025-2028 de l'IFSI
du CHU Grenoble Alpes : 51 blocs de cours, 51 explications en langage simple,
10 blocs d'éponymes, 90 exercices et 13 scripts audio.

## Mettre en ligne

Dépôt : `cemrah1/ifsi-obstructif` → `https://cemrah1.github.io/ifsi-obstructif/`

Trois fichiers suffisent : `index.html`, `content.json`, `questions.json`.
Ils doivent rester **côte à côte**, à la racine du dépôt.

```bash
gh repo create cemrah1/ifsi-obstructif --public \
  --description "UE 2.8 Processus obstructifs — révision pour les ESI" --clone
cd ifsi-obstructif
# y déposer index.html, content.json, questions.json, README.md
git add -A && git commit -m "UE 2.8 — application de révision"
git push -u origin main
gh api -X POST repos/cemrah1/ifsi-obstructif/pages \
  -f 'source[branch]=main' -f 'source[path]=/'
```

Sans `gh` : créer le dépôt sur github.com, glisser les fichiers dans
**Add file → Upload files**, puis **Settings → Pages** → Source
`Deploy from a branch`, branche `main`, dossier `/ (root)`. La première mise en
ligne prend une à deux minutes.

> Ouvrir `index.html` par double-clic **ne marche pas** : le navigateur refuse
> de charger les deux fichiers JSON depuis le disque (`file://`). Il faut un
> serveur. En local : `python3 -m http.server` dans le dossier, puis
> `http://localhost:8000`.

## Ce qu'il y a dedans

| Mode | Contenu |
|---|---|
| Cours décodé | 51 blocs, groupés par système, avec recherche plein texte et la version simple repliée sous chaque bloc |
| Comprendre | les 51 explications seules, pour relire un mécanisme sans le reste |
| Éponymes | 10 blocs : triades, signes, scores, classifications |
| S'entraîner | 90 exercices dans les cinq formats de la formative, avec corrigés commentés et répétition espacée |
| Examen blanc | 21 exercices en 60 minutes, composition tirée au hasard |
| Figure | la planche interactive « Le banc des calibres » |
| Audio | les 13 scripts à lire à voix haute pour s'enregistrer |

La progression (blocs ouverts, boîtes de révision, essais d'examen) est gardée
dans le `localStorage` du navigateur : elle reste sur l'appareil et ne suit pas
d'un téléphone à un ordinateur. Rien n'est envoyé nulle part, il n'y a aucun
compte et aucun traçage.

## Répétition espacée

Chaque exercice a une boîte de 1 à 5. Une réussite fait monter d'une boîte et
repousse la question de 1, 2, 4, 8 puis 16 jours. Un échec la remet en boîte 1
et la ramène dans dix minutes. Le mode **S'entraîner** propose d'abord ce qui
est dû.

## Reconstruire

`index.html` est assemblé, pas écrit à la main :

```
python3 build.py
```

- `shell.html` — la coquille de l'application (styles, balisage, logique)
- `fig/style.css`, `fig/body.html`, `fig/script.js` — la planche interactive
- `extract.py` — relit les quatre livrables `.txt` et régénère `content.json`
- `questions.py` — relit `content.json` et régénère `questions.json`

`build.py` remplace trois jetons de `shell.html` (`/*FIG_CSS*/`,
`<!--FIG_BODY-->`, `/*FIG_JS*/`) par les trois morceaux de la figure.

## Divergences

Là où le cours de l'IFSI et les recommandations publiques ne disent pas la même
chose, les deux valeurs sont données dans les fiches, sans arbitrage. En
évaluation, c'est le contenu du cours qui prime.

## Contenu

Fiches, explications, éponymes, exercices, scripts et figure rédigés pour cette
promotion. Aucun contenu repris d'un autre outil de révision.
