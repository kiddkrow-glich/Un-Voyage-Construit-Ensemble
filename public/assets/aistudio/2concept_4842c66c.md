# A JOURNEY BUILT TOGETHER
## Definitive Creative Direction & Implementation Brief
**Project:** Code for a Cause — SOS SUP'COM  
**Design version:** 1.0 — Finalized  
**Languages:** French and Arabic  
**Platform:** Responsive website  
**Target:** Eight-hour beginner hackathon  
**Status:** Creative direction approved. Ready for implementation.

---

# 1. PROJECT VISION

Build a premium, emotionally engaging, bilingual website that thanks people who have already contributed to SOS Villages d'Enfants Tunisie through the optional supermarket checkout donation operation.

The website must transform a simple donation receipt into a memorable experience.

The central narrative is:

1. A person makes a small contribution.
2. They upload their supermarket receipt.
3. The website recognizes the SOS donation amount.
4. They receive a personalized thank-you presented as a beautiful paper journey ticket.
5. Their contribution is presented as part of a collective effort, visualized through a growing geometric mosaic forming a school.
6. They learn how the 1 DT operation supports children's education.

**The website is a thank-you and awareness platform, NOT a donation platform.**

Absolutely no payment processing, donation form, payment gateway or mechanism for collecting new contributions.

## Central tagline

French:
"Un petit geste ouvre un grand chemin."

Arabic:
"خطوة صغيرة تفتح طريقًا نحو النجاح."

English concept:
"A Journey Built Together."

The website should communicate warmth, gratitude, progress, education and collective achievement.

# 2. DESIGN DIRECTION

## Overall atmosphere

Premium, elegant, modern, welcoming and emotionally engaging.

Avoid making the website look like:
- A generic charity template.
- A children's educational game.
- A corporate financial dashboard.
- An overly decorative AI-generated landing page.

The design must feel like a carefully art-directed campaign experience.

Use strong typography, spacious layouts, meaningful illustrations, subtle shadows and smooth transitions.

## Three defining visual elements

### A. The journey landscape

The homepage features an immersive, full-width illustrated landscape.

A winding road stretches across the landscape toward a school building.

The composition should communicate movement, direction and possibility.

The school is the destination, not a literal representation of an individual child's story.

The landscape must be an original illustration, preferably SVG-based, with distinct visual layers for the sky, road, terrain, educational landmarks and school building.

Use the official SOS colors in the composition.

Do not use generic stock photographs or photographs of children from unofficial sources.

### B. The school mosaic

The collective impact section features a large geometric mosaic.

Individual square or slightly varied geometric tiles form an illustration of a school building.

The tiles progressively reveal their colors according to the collective progress percentage.

The mosaic is the visual representation of collective effort.

It must work responsively, remain recognizable on mobile and have a graceful animation when progress changes.

### C. The paper journey ticket

After receipt recognition and amount confirmation, the receipt transforms into a premium paper-inspired ticket.

Visual properties:
- Warm off-white paper surface.
- Subtle paper grain or texture.
- Perforated or ticket-style edges.
- Soft natural shadow.
- Elegant typography.
- Navy and cyan details.
- Small journey or school illustrations.
- Clear donation amount.
- A prominent thank-you message.

The result should feel like a physical keepsake, not a digital banking receipt.

# 3. OFFICIAL SOS DESIGN SYSTEM

The official SOS charter takes priority over decorative experimentation.

## Official colors

Use the exact values below.

| Color | HEX | Intended usage |
|---|---|---|
| SOS Cyan | #00AEEF | Headers, accents, highlights |
| Action Blue | #0077CC | Buttons and links |
| Night Navy | #0E0868 | Strong sections and headings |
| Heart Rose | #C82A45 | Emotional moments only |
| Ink | #232323 | Main text |
| Cloud | #F8FAFC | Backgrounds and cards |

Recommended proportions:
- Cloud and white dominate the interface.
- Navy provides depth and contrast.
- Cyan connects the different sections.
- Action Blue is reserved for interactive actions.
- Heart Rose is used sparingly.

Never use Heart Rose for buttons.

## Typography

- Cairo: headings and Arabic typography.
- Quicksand: buttons.
- Maintain clear readable body text.

Do not replace the specified fonts with arbitrary alternatives.

## Shape language

- Rounded pill-shaped buttons.
- Softly rounded cards.
- Consistent corner radii.
- Subtle shadows.
- Spacious sections.
- Clean alignment.

## Brand rules

- Use the original SOS logo unchanged.
- Never recolor or distort the logo.
- Follow the warm, family-centered tone.
- One main action per screen.
- Every page must disclose that the website is a non-official hackathon prototype.

# 4. WEBSITE STRUCTURE

Implement a cohesive website with the following main experiences:

1. Home — the journey landscape.
2. Receipt Scanner — upload and recognize the receipt.
3. Thank You — personalized paper ticket.
4. Collective Impact — school mosaic.
5. The 1 DT Operation — explanation.
6. About and Footer — official information and prototype disclosure.

The experience should not feel like a collection of unrelated pages.

Use a consistent navigation system and smooth transitions.

# 5. SCREEN 01 — HOMEPAGE

## Main objective

Introduce the campaign, communicate the concept and encourage visitors to discover their contribution.

## Header

Include:
- Original SOS logo.
- Minimal navigation.
- French/Arabic language selector.
- A link to the collective impact section.

The header should be clean and visually light.

## Hero section

Use a full-width illustrated landscape.

This is a deliberate design choice: the landscape should occupy the entire visual width of the hero rather than appearing as a small illustration inside a card.

Composition:
- A beautiful sky.
- A winding road stretching across the landscape.
- Subtle hills or landscape layers.
- Small educational landmarks alongside the road.
- A recognizable school building at the destination.

Place the headline and primary call to action in a clear, readable area of the composition.

Headline:
"Un petit geste ouvre un grand chemin."

Supporting text:
"Vous avez contribué à soutenir l'éducation des enfants. Découvrez ce que votre geste représente."

Primary button:
"Scanner mon ticket"

Secondary link:
"Découvrir notre parcours collectif"

The primary button must be visually dominant.

The hero must remain readable on small screens. On mobile, reorganize the illustration and text rather than shrinking the entire desktop composition.

## Hero animation

On initial page load:
1. Reveal the headline.
2. Draw the winding road progressively.
3. Reveal the educational landmarks.
4. Bring the school destination into view.

Use gentle, polished animation. Avoid excessive movement and long loading animations.

# 6. SCREEN 02 — RECEIPT SCANNER

## Main objective

Accept a photograph of the supermarket donation receipt and correctly identify the amount associated with the SOS donation.

This is mandatory functionality.

## Interface

Headline:
"Votre ticket est le point de départ."

Subtitle:
"Importez une photo de votre reçu pour découvrir votre contribution."

Provide:
- Drag-and-drop upload on desktop.
- File selection.
- Camera/photo upload support on mobile.
- Receipt image preview.
- Ability to replace the image.
- Clear supported image formats and file size limits.

Use a large, attractive upload area with a scan/document icon and a clear upload action.

## Recognition logic

The system must inspect the receipt and identify the donation line:

"Don volontaire SOS"

Extract the amount associated with this line, not the overall purchase total or another receipt amount.

Use the sample receipts supplied by the organizers for testing.

The OCR implementation must account for:
- Different image quality.
- Different receipt layouts.
- Text recognition errors.
- Decimal separators and currency formatting.
- Missing or ambiguous donation lines.

Do not assume that the largest numerical value on the receipt is the donation.

## Scanning animation

After upload:
1. Display the receipt preview.
2. Show a subtle scanning line.
3. Display a progress state.
4. Highlight the recognized donation line.
5. Extract the associated amount.

The scanning animation must reflect actual processing. Do not display a fake successful recognition while processing has failed.

## Amount confirmation

Show the detected amount prominently.

Example:
"Montant détecté : 2,000 DT"

This amount is illustrative only.

Provide:
- Confirm amount.
- Correct amount manually.
- Retry recognition.

The donor must always be able to correct an OCR error.

## Error states

Implement clear interfaces for:
- No SOS donation line found.
- Unreadable receipt.
- Multiple possible donation amounts.
- Unsupported file.
- OCR processing failure.

Never allow an unrecognized total to be silently treated as the donation.

# 7. SCREEN 03 — PERSONALIZED THANK-YOU

## Main objective

Deliver the most emotionally memorable moment of the experience.

## Transition

After successful amount confirmation:
1. The receipt gently moves toward the center.
2. A paper ticket emerges through a smooth transformation.
3. The ticket becomes fully visible.
4. The donation amount appears.
5. The personalized thank-you message is revealed.

The transition must feel like a paper object being presented to the user.

Keep it lightweight and ensure the experience works without animation.

## Paper ticket design

Use:
- Warm off-white background.
- Very subtle paper texture.
- Perforated ticket-style edges.
- Soft shadow.
- Navy text.
- Cyan graphic accents.
- Small educational/journey illustration.
- Original campaign branding.

Ticket content:

Campaign title:
"UN GESTE QUI COMPTE"

Main message:
"Merci pour votre contribution."

Supporting message:
"Votre geste rejoint un mouvement collectif en faveur de l'éducation."

Amount:
Display the confirmed contribution.

Destination:
"Vers la réussite"

Use the exact confirmed amount, with proper currency formatting.

## Personalized messaging

The thank-you wording must adapt to the donation amount, as required by the challenge.

Implement configurable message variations based on amount ranges.

The message must always remain positive and appreciative.

Never imply that someone who contributed a smaller amount is less important.

Never invent a direct conversion such as "your 1 DT bought a book" unless SOS has supplied and validated that exact relationship.

## Shareable card

Provide an optional secondary action:

"Partager mon message de remerciement"

Generate a shareable version of the ticket.

It should contain:
- Campaign tagline.
- Thank-you message.
- Contribution amount, where appropriate.
- Original visual identity.
- Small campaign/prototype signature.

Do not include receipt photographs, personal information or identifying information.

If image generation is unavailable, preserve the ticket's visual design through an alternative share/download implementation.

# 8. SCREEN 04 — COLLECTIVE IMPACT AND SCHOOL MOSAIC

## Main objective

Display collective progress and visually communicate how donations help support educational needs.

This feature is mandatory.

## Section headline

"Ensemble, nous avançons."

Supporting text:
"Chaque contribution fait partie d'un mouvement collectif."

## Main visual

Create a large geometric mosaic of a school building.

The school must be recognizable from its overall silhouette.

Individual tiles should have a consistent geometric language.

At low progress:
- Most tiles are neutral or lightly outlined.
- A visible portion begins to acquire the campaign colors.

At higher progress:
- More tiles become colored.
- The school illustration becomes more complete.
- Milestone indicators activate.

At full progress:
- The school mosaic is fully revealed.
- Display a celebratory but elegant completion animation.

## Progress percentage

Show the collective progress percentage clearly.

The percentage must be based on a configurable, traceable calculation.

When real campaign data is available:

Progress = verified collective contributions / verified campaign target × 100.

Cap visual progress at 100% unless the organizers explicitly define a different presentation.

When actual data is not available:
- Use simulated values only.
- Clearly display a visible DEMO or DÉMONSTRATION label.
- Never imply that invented statistics come from SOS.

Do not fabricate donation totals, campaign targets, beneficiary counts or financial achievements.

## Milestones

Three educational categories must appear:

1. Les fournitures — school supplies and stationery.
2. Les livres — educational materials.
3. Le transport scolaire — transportation.

Each milestone should have:
- A custom illustration.
- A concise explanation.
- A visual activation state.
- A progress threshold configurable by the organizers.

Do not invent exact donation-to-item conversions or suggest that one person's contribution directly purchased a particular object.

Use validated official information for factual claims.

## Connecting the personal and collective experiences

After confirming a contribution, briefly illuminate or highlight a tile as a visual metaphor.

Display:

"Votre geste rejoint le chemin collectif."

Do not claim that an individual contribution has permanently updated the campaign mosaic unless the backend has successfully recorded it in the aggregate.

The tile animation can be a temporary presentation effect when operating in demo mode.

# 9. SCREEN 05 — THE 1 DT OPERATION

## Main objective

Clearly explain what the operation is and how it works.

Headline:
"Comment fonctionne l'opération 1 DT ?"

Use a three-step illustrated explanation.

STEP 01 — VOS ACHATS

Vous faites vos courses dans un supermarché partenaire.

Illustration: supermarket checkout.

STEP 02 — VOTRE GESTE

Vous pouvez ajouter une contribution volontaire de 1 DT ou plus lors du passage en caisse.

Illustration: receipt and checkout.

STEP 03 — L'IMPACT COLLECTIF

Les contributions soutiennent les besoins éducatifs des enfants.

Illustration: books, stationery and school transportation.

Follow the campaign context supplied by the organizers and use SOS's official website for additional factual information.

Avoid making unsupported numerical claims.

This section must educate visitors, not ask them to donate.

# 10. SCREEN 06 — FOOTER AND ABOUT

Keep this section lightweight.

Include:
- Original SOS logo.
- Short official organization description.
- Link to the official website.
- Verified campaign-related information.
- Language selector.
- Prototype disclaimer.

Required disclaimer in French:

"Prototype réalisé dans le cadre du hackathon Code for a Cause. Ce site n'est pas le site officiel de SOS Villages d'Enfants Tunisie."

Provide an equivalent Arabic disclaimer.

The disclaimer must be visible on every page, not just hidden in a footer that is omitted from other screens.

# 11. BILINGUAL REQUIREMENTS

Languages:
- French.
- Arabic.

Default language:
French.

Arabic must support genuine right-to-left presentation.

Implement:
- Language switching without a full page reload.
- Direction-aware layouts.
- Proper Arabic typography using Cairo.
- Right-aligned Arabic text.
- Appropriate navigation and icon direction.
- Localized labels and messages.
- Localized currency/number presentation.
- Preservation of the currently confirmed amount and active experience when changing language.

Do not simply translate visible strings while keeping the entire layout left-to-right.

All application text must use a consistent translation structure so that content is easy to review and update.

# 12. ASSET INVENTORY

Prepare or source the following assets.

## Official assets

- Original SOS Villages d'Enfants logo.
- Cairo font.
- Quicksand font.
- Approved official photographs, only if needed.

The logo must come from the official organization or organizers.

Never use unofficial children's photographs.

## Original illustrations to produce

1. Full-width journey landscape.
2. Winding road.
3. School destination.
4. Supermarket checkout illustration.
5. Receipt/document illustration.
6. Stationery illustration.
7. Books illustration.
8. School bus illustration.
9. Geometric school mosaic.
10. Thank-you ticket graphics.

Prefer custom SVG and CSS illustrations.

Use reusable vector components wherever possible.

Do not generate a different visual style for every illustration. All assets must use the same visual language.

Suggested asset organization:

- assets/brand/
- assets/illustrations/
- assets/mosaic/
- assets/ticket/
- assets/icons/
- assets/fonts/

# 13. MOTION AND INTERACTION SYSTEM

Use animation purposefully.

Priority interactions:

1. Full-width landscape and road reveal.
2. Receipt scanning animation.
3. Receipt-to-paper-ticket transformation.
4. Thank-you message reveal.
5. Progressive school mosaic filling.
6. Milestone activation.

Use smooth transitions and consistent easing.

Avoid:
- Excessive parallax.
- Continuously moving backgrounds.
- Unnecessary decorative animations.
- Long loading delays.
- Animations that interfere with receipt processing.

Respect reduced-motion accessibility preferences.

# 14. RESPONSIVE DESIGN

Mobile-first implementation is mandatory.

Desktop:
- Full landscape hero.
- Spacious compositions.
- Larger mosaic.
- Centered paper ticket.

Tablet:
- Adapted landscape composition.
- Appropriate text/illustration balance.
- Responsive mosaic.

Mobile:
- Stacked hero content.
- Properly cropped or reorganized landscape.
- Large upload target.
- Readable receipt preview.
- Ticket fitted to screen width.
- Mosaic scaled without losing the school silhouette.
- Accessible language switching.
- Comfortable tap targets.

Never solve mobile responsiveness merely by shrinking the desktop page.

# 15. DATA AND PRIVACY

The challenge explicitly prohibits payment collection.

Do not implement:
- Payment processing.
- Donation forms.
- Payment APIs.
- New donation submissions.
- User registration.
- Donor accounts.

Only the donation amount may be retained.

Receipt photographs must be processed temporarily and discarded after recognition.

Do not retain:
- Receipt images.
- Full OCR text.
- Names.
- Email addresses.
- Telephone numbers.
- Payment details.
- Identifiable donor profiles.

If an external OCR provider is considered, ensure the processing approach is appropriate and approved; do not assume an external service can retain uploaded receipts.

For aggregate progress, use only authorized contribution amounts and validated campaign targets.

# 16. FUNCTIONAL ACCEPTANCE CRITERIA

The implementation is not complete until all mandatory items pass.

F1 — Receipt upload:
A user can upload a photograph of a donation receipt.

F2 — Recognition:
The system extracts the amount associated with "Don volontaire SOS", not an unrelated receipt amount.

F3 — Thank-you:
A successful recognition leads to an amount-adapted thank-you.

F4 — Collective impact:
The progress percentage and corresponding mosaic/milestones render correctly.

F5 — Operation explanation:
The website explains the voluntary 1 DT operation.

Q1 — End-to-end:
A visitor can complete the entire experience without errors.

Q2 — Online deployment:
A public website URL is available.

Q3 — Mobile:
All screens and interactions work on smartphones.

Q4 — SOS identity:
The official logo, colors, typography and tone are respected.

Q5 — Honesty:
All invented statistics and simulated campaign progress are clearly labeled DEMO.

Q6 — Safety:
No payment is collected and only the donation amount is retained.

Additional checks:
- Both languages work correctly.
- Arabic RTL is correctly implemented.
- Manual OCR correction works.
- Failed OCR never generates a false successful thank-you.
- Receipt data is discarded after temporary processing.
- The shareable card contains no private receipt information.
- Reduced-motion settings are respected.

# 17. IMPLEMENTATION PRIORITIES

The hackathon lasts eight hours. Prioritize the working experience.

Priority 1:
Visual foundation, global layout, official identity, bilingual framework.

Priority 2:
Receipt upload and reliable donation amount recognition.

Priority 3:
Amount confirmation and personalized thank-you.

Priority 4:
School mosaic and collective progress.

Priority 5:
1 DT explanation, footer and prototype disclaimer.

Priority 6:
Animation polish, responsive verification and deployment.

Do not implement the optional chatbot before the mandatory functionality works.

Do not over-engineer the backend or introduce unnecessary infrastructure.

The technology stack may be chosen based on the simplest reliable implementation, provided it supports the full experience.

# 18. FINAL INSTRUCTIONS TO QODER

Treat this document as the approved creative direction.

Do not redesign the concept into a generic charity landing page.

Preserve the three core visual signatures:
- Full-width journey landscape.
- Geometric school mosaic.
- Physical-paper-inspired thank-you ticket.

Maintain consistency across every screen and both languages.

Use the supplied sample receipts for actual OCR testing.

Never fabricate successful OCR results, statistics or campaign achievements.

Prioritize end-to-end functionality, readability, accessibility and the official SOS charter.

Use reusable components and keep the implementation easy to maintain.

Use original SVG illustrations where practical.

Any reused templates or code must be acknowledged as required by the hackathon specification.

## Required final deliverables

1. Complete working website.
2. Source code repository.
3. Publicly accessible deployment.
4. Functional receipt-to-thank-you-to-progress demonstration.
5. Working French and Arabic interfaces.
6. A short README explaining setup, demo data, environment variables and deployment.
7. A clear note identifying any simulated data and reused assets/code.

**Final product principle:**

The website must not merely tell people that their contributions matter.

It must let them experience how an individual gesture becomes part of a collective journey.