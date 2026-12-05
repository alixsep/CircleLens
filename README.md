# CircleLens

CircleLens turns the people around you into a practical relationship map. Add people, estimate what they bring, understand how they connect, and choose a useful next step.

![CircleLens screenshot](images/sample-screenshot-v.0.5.0.webp)

## The workflow

1. **Map** your circle by adding people and connecting them, importing them from your phone or Google contacts, or starting from the sample network in the quick guide.
2. **Estimate** three current outcomes from 0–5: wealth/access (W), social or romantic reach (R), and status/influence (S).
3. **Analyze** your network through six lenses: goal fit, warm paths, bridge resilience, reciprocity, dormant ties, and coverage. Each lens ranks what it finds and highlights it on the map.
4. **Act** on a weekly plan of one to five moves picked from that analysis, such as checking in, giving first, asking, introducing, or stepping back. Do them in real life, then tap how each person responded; your map, network capital, and streak update from that. Skip a move that doesn't fit this week and another takes its place; a suggestion to step back can always be turned down. Moves follow generous tit-for-tat: one cold response earns a second chance; after two in a row, the plan suggests stepping back. Check-ins go first to the people your network would lose the most without, and favors go to ties likely to last. Treat every move as a conversation prompt—not as proof of intent, consent, or obligation.
5. **Focus** on one person you want to reach, from the map, their editor, or search. CircleLens shows the warmest routes to them through people you know, favoring different people on each route and people strong in your goal, and puts their next steps at the top of your weekly plan. A quiet tie gets a check-in before you ask it for an introduction, and each introduction shortens the route until you're connected.

Each person has a notes field, and the History panel keeps a log of your contacts: moves you finish and anything you log yourself, with when and how they responded, and any entry can be corrected later. That history drives the tit-for-tat logic above. Choose how often you want to keep in touch with someone, from every week to every year; once they're due, the History panel lists them and your weekly plan starts with a check-in. Search finds people by name and by anything you wrote in their notes or history. Every edit can be undone with Ctrl+Z (⌘Z on macOS).

## Contacts

Import a vCard (`.vcf`) or CSV file exported from your phone, Google Contacts, or Outlook. Nobody is added until you pick them, so a phone book of a thousand entries can't flood a map of forty people. Chosen people join as acquaintances around you, along with their phone numbers and emails.

Importing the same file again, every month for example, doesn't create duplicates. People are recognized by any shared phone number or email, whatever the formatting, or by name when only one person on your map has that name and no contact details yet. People already on the map keep their name, estimates, and place, and pick up any new numbers or emails. You can export everyone on your map as a vCard file too.

## Your data

Your graph stays in the browser. Export a JSON backup when you want to keep a copy; CircleLens reminds you once your network is worth keeping. Lock it with a passphrase from the app menu and everything saved on the device, and every backup you export, is encrypted with AES-GCM under an Argon2id key. It locks itself after two minutes in the background. Setting a passphrase also gives you a recovery key, the only other way in if you forget it; keep it somewhere other than the device. Without either, nobody can open the map, and the only way forward is to erase it and start over. Install CircleLens from the browser or the app menu to use it like a desktop or phone app; it works offline, and offers to reload when a new version is ready.

## Run locally

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

## License

This project is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0).
