# The eight removed, the readout everywhere, and the locked card at 0

**2026-11-06.** Reply to `designer-answers-settings-26-2026-11-06.md`. One sheet, `slider-readout-2026-11-06.png`, at 2x: Card Internals before and after the readout.

## Built as you decided

**The eight dead settings are gone,** from the panel and from what's saved. Two sections held nothing else, so they went with them: the Campaign Viewer's "Cover Image & Responsive" and General's "Auth Bar". A site with a saved value keeps working: the value is ignored, and it's dropped the next time settings are saved. A settings file that still includes one saves without error. The changelog names each removal and why it went, in your words.

One thing the tests found: saving settings used to carry every stored value along, known or not, so a removed setting's value would never have left the database. Saving now keeps only settings that exist, as the classic WordPress settings page already did.

**Every slider ends in its value,** by default in the framework, so Settings gets it without asking. It's a 40px column of tabular figures, with the slider's unit where it has one. A fraction reads at the slider's step, "0.35" rather than a long float. The colour picker's hue and opacity read "210°" and "50%". The builder's sliders already had it.

**A locked card at 0 isn't rendered.** It no longer takes space, a tab stop or a reading. Above 0 it stays, faded, as before.

**The two descriptions** use your wording.

Nothing else is open on my side.
