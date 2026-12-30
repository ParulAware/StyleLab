# StyleLab

A digital closet that dresses a person in your clothes, plans your week and learns what you like.

**[Open the live app](https://style-lab-kappa.vercel.app)**, then choose **Try on** and **See a finished try-on**.

<table><tr>
<td width="36%"><img src="docs/try-on.gif" alt="Dragging a slider between a model in base layers and the same model in a floral dress and heels"></td>
<td><img src="docs/home.jpg" alt="StyleLab home page with a large fashion photo and today's outfit"></td>
</tr></table>

Built with Next.js, TypeScript and React. There's no account and no database server: clothes, photos and ratings stay in the browser, and background removal and taste learning run there too.

## What it does

- **Dresses a person in a whole outfit.** Clothes, shoes and a hat go on in one step with an image model (FLUX.2 klein 4B). Drag a slider to compare before and after.
- **Learns your taste.** Rate outfits in the stylist and a small model retrains in the browser each time.
- **Removes photo backgrounds in the browser** with a neural network (U²-Net-p) running through WebAssembly.
- **Plans your week** without repeating looks or wearing the same clothes two days running, where it can.
- **Makes magazine covers** from saved looks, with the title standing behind the person.
- **Installs as an app** on phones and laptops, and opens without internet. A closet can be saved to a file and moved to another device.
- **Shows closet insights:** colour palette, most versatile pieces and clothes you've never worn.

<table><tr>
<td><img src="docs/stylist.jpg" alt="Stylist page showing suggested outfits with love and reject buttons"></td>
<td width="30%"><img src="docs/lookbook.jpg" alt="Magazine cover made from a saved look"></td>
</tr></table>

## How the stylist learns

1. **Rules first.** Each possible outfit is scored on occasion, weather, colour harmony, mood, aesthetic and how recently it was worn.
2. **Outfits become numbers.** 20 features between 0 and 1, such as the share of neutral colours, contrast, layers and style.
3. **A logistic regression learns from "Love it" and "Not for me".** It has L2 regularisation and trains by gradient descent, written from scratch in [`lib/taste.ts`](lib/taste.ts).
4. **The two are blended.** The model's say grows with the number of ratings, up to 70%, so a few clicks can't take over.

I chose logistic regression because there are only a handful of ratings per person, and because its weights can be shown to the user in plain words ("You lean towards dresses and Coquette style").

### Does it work?

![Share of suggested outfits that were liked, rising with the number of ratings](docs/learning.svg)

| Outfits rated | AUC on unseen outfits | Top 6 suggestions liked |
|---:|---:|---:|
| 0 (rules only) | 0.50 | 37% |
| 12 | 0.68 | 56% |
| 24 | 0.77 | 65% |
| 48 | 0.84 | 70% |

These are **simulated people, not real users**: 300 of them, each with a favourite colour and style, a preference for dresses or separates, and a 10% chance of changing their mind. Their tastes don't follow the model's own formula, the app only learns from outfits it chose to show, and scores use outfits that were never rated. By chance, 38% would be liked. Run it with `npm run evaluate`; the code is in [`evaluation/taste.eval.ts`](evaluation/taste.eval.ts).

## How it fits together

```mermaid
flowchart LR
  subgraph Browser
    A[Garment photo] --> B[Background removal<br/>U²-Net-p, WebAssembly]
    B --> C[(IndexedDB)]
    C --> D[Stylist<br/>rules and taste model]
    D -->|suggests| E[Outfit]
    E -->|love it / not for me| D
  end
  E --> F[Next.js API route<br/>keeps the token private]
  F --> G[FLUX.2 klein 4B<br/>on Hugging Face]
  G -->|picture, saved for reuse| C
```

| Part | Code |
|---|---|
| Taste model | [`lib/taste.ts`](lib/taste.ts) |
| Outfit scoring | [`lib/stylist.ts`](lib/stylist.ts) |
| Background removal | [`lib/segment.ts`](lib/segment.ts) |
| Try-on prompt and saved results | [`lib/outfit.ts`](lib/outfit.ts), [`lib/try-on.ts`](lib/try-on.ts) |
| Try-on server route | [`app/api/ai-try-on/route.ts`](app/api/ai-try-on/route.ts) |
| Week planner | [`lib/planner.ts`](lib/planner.ts) |
| Offline support | [`public/sw.js`](public/sw.js) |
| Moving a closet | [`lib/backup.ts`](lib/backup.ts) |
| Lookbook cover | [`lib/lookbook.ts`](lib/lookbook.ts) |

## Two problems worth telling

**The dress went on over the trousers.** The first try-on model kept whatever the person was already wearing. I switched to models in plain base layers and to an image model that takes the person and every garment at once. That also cut a three-piece outfit from three runs to one, which matters with a small free quota.

**Free GPU time runs out.** Every finished picture is saved under a key made from the person and the outfit, so the same look is never generated twice. Results for the sample closet ship with the project, so the public site shows real try-ons without a token.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev       # http://localhost:3000, with a sample closet to explore
npm test          # logic tests
npm run evaluate  # the taste model results above, about a minute
```

**To turn on try-on,** create a **Read** token at https://huggingface.co/settings/tokens. On Windows, double-click `Set up AI.bat` and paste it. Otherwise copy `.env.example` to `.env.local` and put it after `HF_TOKEN=`. Free accounts can make a few pictures a day.

**To put it online,** import the repository at https://vercel.com/new. Leave `HF_TOKEN` out, or visitors will use up your daily limit.

## Limits

- The taste model has only been measured on simulated people.
- The AI redraws the whole picture, so faces can change slightly and lengths are not exact.
- Data lives on one device. A closet can be moved with a file, but there is no login or automatic sync.

## Credits

- The try-on models are not real people. They were generated with FLUX.2 klein 4B.
- Inspiration photos: photographers on [Unsplash](https://unsplash.com/license), credited in the app.
- Sample clothes: [clothing-dataset-small](https://github.com/alexeygrigorev/clothing-dataset-small), free for any use.
- Background removal: [U²-Net](https://github.com/xuebinqin/U-2-Net), Apache-2.0, converted by [rembg](https://github.com/danielgatis/rembg).
- Try-on: [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) by Black Forest Labs, Apache-2.0.
- Weather: [Open-Meteo](https://open-meteo.com), non-commercial use.
