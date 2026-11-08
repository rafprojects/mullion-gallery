# The last of Mantine's fixed colours: three questions before I move them

**2026-11-08.** To close the migration's colour work. One sheet, at 1x, as the product is today on default-light and default-dark: `last-colours-today-2026-11-08.png`.

About fifty places still read Mantine's own colours. Most have a role and I'm moving them now, as you filed them: muted text (twelve `dimmed` reads) to `textMuted`, the request form's check mark to the success role, the builder gallery's two notices to the framework's warning and info alerts, the media tab's drop line to `primaryStroke` dashes as the drop zone has, the mask panel's drop highlight the same, and the builder's fifteen surface reads onto the builder's own palette. Three groups have no role to move to, so they are yours.

## 1. Analytics: the stat icons and the chart's two lines

The four stat cards each carry an icon in a different Mantine hue (blue, teal, violet and orange), and the chart draws Views in blue and Unique in teal. None of these is a theme colour, so they're the same on every theme and nobody has measured them against the chart's ground.

I'd make the icons `textMuted`: the label already says what each number is, so the colour is decoration. For the lines I'd use rule 27's answer, a kind carried by its dash rather than its hue: Views a solid `primaryStroke` line, Unique a dashed `textMuted` line, with the legend showing the dash. `primaryStroke` is 3:1 on every ground by construction, the two lines differ in both lightness and pattern under any colour vision, and a theme whose accent equals its primary still has two lines that can be told apart.

## 2. The template picker's hover glow

Hovering a template card lights its edge blue for a built-in template and green for a custom one; "Start blank" lights `borderStrong`, as you set on 2026-11-06. Every card already carries a "Built-in" or "Custom" badge, so the hue repeats what the badge says, in Mantine's colours. I'd give every card the same hover as "Start blank".

**Noticed while capturing it:** each card's name is cut off at about nine characters ("Client pro…", "Our event…") to leave room for the badge on the same line. Should the badge move under the name, or the name wrap?

## 3. The Settings drawer's coloured edge

When the gallery belongs to a space, the Settings drawer draws a 2px edge on its leading side in one of six Mantine hues, picked from the space's id. It was there to match the space badges in the auth bar and the admin panel, but those are gone, and nothing else in the product shows a space's colour now. Your dev site shows it on a WordPress page with a space; this capture can't, so it isn't on the sheet. I'd drop it. If a space should have a colour of its own, it needs a palette that is ours and somewhere it means something.

The rest of the batch comes to you with before-and-after captures when it is built.
