# StyleMath

Find secondhand clothes on Depop that fit your body, your coloring and your taste, using math.

Enter your measurements, coloring and style preferences. Pull listings from Depop with one click
in your own browser. StyleMath ranks every listing from 0 to 100 and shows why.

## Run it

Double-click `start.command`, or:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765. Everything is saved in your browser and nothing is uploaded.

## How it works

1. **You:** about 18 body measurements, skin, hair and eye color (picked from a swatch or a selfie),
   undertone tests, and a style quiz covering 14 aesthetics, patterns, fit, colors, budget and brands.
2. **Your numbers:** what StyleMath works out from that:
   - sizes: top size, W/L, shoe size, body shape, frame size
   - ratios: BMI, waist-to-hip, Adonis index, leg ratio and more
   - ideal garment measurements: pit-to-pit, shirt length
   - skin ITA° and Fitzpatrick type
   - undertone, contrast, and your 12-season color palette
3. **Shop:** drag the "Send to StyleMath" bookmarklet to your bookmarks bar. On any Depop search, it
   collects about 80 listings, reads 40 descriptions for measurements, and sends them to StyleMath.
   Depop blocks server-side scrapers, so this runs in your own browser.
4. **Picks:** each listing gets a score from four parts:

   | Part | Weight | How it's scored |
   | --- | --- | --- |
   | Style | 40% | Logistic regression on words, brand, category, color and price, seeded by your quiz and retrained on every 👍/👎 |
   | Color | 25% | Garment colors pulled from the photo with k-means, compared to your season palette with CIEDE2000, plus garment contrast vs your personal contrast |
   | Fit | 25% | Seller measurements (pit-to-pit, length, waist, inseam) vs your ideal, falling off on a bell curve, or the size label vs your size |
   | Price | 10% | Against your budget |

"Rate 10 quickly" asks about the listings the model is least sure about, so it learns your taste fastest.

## Files

- `engine.js`: all the math (color science, body ratios, size charts, parsing, scoring, model)
- `app.js`: the interface
- `bookmarklet.js`: the Depop collector

## Notes

Color seasons and undertones are fashion color theory, not hard science. ITA° and CIEDE2000 are real
colorimetry. Size charts are standard US charts, and brands vary.
