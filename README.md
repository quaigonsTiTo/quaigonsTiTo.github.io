# quaigonstito.github.io

Startseite für meine Projekte: https://quaigonstito.github.io/

Jedes öffentliche Repo erscheint von selbst als Kachel. Der Ablauf „Startseite aktualisieren“ läuft jede Nacht, liest die Repos aus, fotografiert die Apps und veröffentlicht die Seite. Wer nicht warten will, startet ihn unter **Actions** mit **Run workflow**.

Forks und dieses Repo selbst bleiben außen vor. Ohne GitHub Pages zeigt die Kachel „Noch nicht online“ und ist nicht anklickbar.

## Woher die Angaben kommen

| Angabe | Reihenfolge |
| --- | --- |
| Name | `einstellungen.json`, sonst Seitentitel der App, sonst Repo-Name |
| Teaser | `einstellungen.json`, sonst Beschreibung des Repos auf GitHub, sonst `meta description` der App |
| Bild | Screenshot der laufenden App |

In `einstellungen.json` lassen sich Texte je Repo überschreiben und Repos ausblenden:

```json
{
  "ausblenden": ["test-repo"],
  "projekte": { "zuse-z3": { "titel": "Zuse Z3", "teaser": "Simulation der Zuse Z3 von 1941." } }
}
```

Zeigt eine App beim Start nur einen Dialog, nennt `"klicks": ["Später"]` die Knöpfe, die vor dem Foto der Reihe nach gedrückt werden.

Die Schrift Barlow Semi Condensed steht unter der SIL Open Font License, siehe `schrift/LIZENZ.txt`.
