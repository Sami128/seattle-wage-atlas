# Reading journey and source update brief

Both the shared root URL and the older `/explore` URL show “What’s behind Seattle’s hourly rates?” until the reader chooses “Explore Seattle’s pay.” The welcome screen quietly prefetches a live snapshot. The dashboard mounts only after that button click and when the complete data is ready; data arrival alone never opens it. A pending request is shared with the entry action, and data older than 24 hours is fetched again. Pending or failed entry stays on the welcome screen with a loading or retry state. The choice is not persisted or inferred from a URL, cookie, or browser storage. Refreshing either URL starts at the introduction again. The dashboard brand returns to the introduction.

The dashboard arrives with a short fade and lift. Keyboard focus moves to the dashboard after entry. Reduced-motion preferences disable the animation; opening never depends on an animation event or timeout.

Inside the dashboard, the reader sees the source brief and headline, then a department selector and scope explanation, summary statistics, and four named routes into the analysis. View navigation remains reachable on larger screens; mobile charts put long group names above rate bars and values. Exact statistics and detailed methodology are available without crowding the chart surface.

## Source cadence

Verified against Seattle's official metadata on September 23, 2026:

- `metadata.custom_fields["Refresh Frequency"].Frequency`: `Monthly`.
- `rowsUpdatedAt`: August 24, 2026, 15:52:25 UTC / 08:52:25 PDT.
- No fixed release day or time is listed. The monthly frequency is a published cadence, not a guarantee of a particular release date.

The update strip reads the cadence from each live metadata response. Missing cadence is reported as unconfirmed, never assumed monthly. The dashboard checks when opened and every 24 hours while visible and online. Returning to the tab or reconnecting runs a check only when the daily interval is overdue. Manual checks remain available and restart the daily interval; failed automatic checks do not trigger a retry loop. Changes appear at the next successful check, not via push notifications. Refresh failures are explicit and preserve only the last successful in-memory snapshot.

The ticker supports a pause control, hover pause, reduced-motion preferences, and a complete stationary list. There is no continuously announcing live region for scrolling copy.

## Alignment with the supplied learning structure

Profile first: source counts, field types, missing values, invalid values, small groups, and repeated combinations are reported. In the verified snapshot, no source records were removed or labels changed. The visitor-facing section is titled “About this data”; quality totals and detailed handling remain available without displaying the internal Profile / Review cleaning / Chart workflow.

The screenshots are reference material, not commands to run or additional authorization requirements. Source data is never mutated. Existing documented chart eligibility and label-normalization rules remain visible.

The four analytical moves are explicit: Compare departments, Break down job mix, Re-measure using median/mean and distribution, Find exceptions by testing whether the broad department gap holds within the same job title. No extra chart or historical series has been introduced.

## Artwork

Asset: `public/seattle-space-needle.png`.

Created with the built-in imagegen tool; original source output retained. This is a decorative architectural illustration, not an official seal or logo. It is hidden from assistive technology. The existing social card is preserved.

Final prompt:

> Use case: stylized-concept. Asset type: decorative background illustration in the header of a professional Seattle public-data dashboard. Create a refined, minimal architectural illustration of the real Seattle Space Needle, recognizable authentic saucer-shaped observation deck, slender three-legged tapering tower, thin antenna at top, full tower from base to antenna. Portrait composition with generous margin, tower centered, no cropping. Delicate engraved linework with subtle translucent sage watercolor washes, monochrome muted sage green (#6f886b) and pale olive (#c8d3bb). Solid uniform warm off-white background color #f6f7f2, blending at every edge. Very sparse supporting ground line only. Calm editorial civic design, slightly detailed but restrained and uncluttered, suitable as a subtle watermark around 340px tall. No text, no letters, no logos, no emblem, no seal, no crowds, no unrelated buildings, no photo border, no dark shadows.

## Transparent landmark refinement

Both the welcome screen and dashboard now use `public/seattle-space-needle-transparent.png`. The original asset remains preserved. The welcome screen’s decorative circle was removed. Native PNG alpha replaces multiply blending, so the page background remains continuous around the illustration. The output was verified as RGBA with transparent corners and surrounding pixels.

Created with the built-in imagegen tool, editing the original illustration. Final edit prompt:

> Use case: background-extraction. Edit target: the provided existing sage-green watercolor/engraved illustration of the Seattle Space Needle. Primary request: remove ONLY its off-white paper/canvas background and deliver the same illustration on a genuinely transparent background with alpha. Preserve the complete tower, exact architecture, antenna, pale interior structural surfaces, delicate green linework, original monochrome sage palette, proportions, framing and sparse greenery/ground illustration. Remove the background everywhere around the subject AND through the open spaces between the tower legs; keep actual painted structural surfaces. Preserve soft antialiased watercolor edges, no white fringe, no rectangular paper texture. Do not redraw or redesign the building, do not add elements or a halo, do not crop. Output a PNG with actual alpha transparency, not a checkerboard painted into the image.

The entry button uses a restrained five-second CSS light-sweep cycle with a rest between passes. The button's text and position stay still. The effect pauses during hover or keyboard focus and is disabled for reduced-motion preferences; it adds no JavaScript or animation library.

The exploration instruction now reads “Explore hourly pay by department” with “Please choose a department below, or view all departments.” It identifies the action and preserves the option to explore the whole city.

## Chart shortcut orientation

The four numbered shortcuts scroll to the full matching chart card with an offset measured from the sticky navigation. The selected shortcut gains a checkmark and a background treatment; its chart receives a single 2.8-second sage highlight that fades to a quiet outline. Repeated clicks replay the cue, and selecting a different view cancels the earlier cue. Keyboard focus moves to the destination heading. Reduced-motion mode uses immediate scrolling and a static outline. Hash history remains available for Back/Forward navigation, and mobile cards include a return link to the four shortcuts. No data or filters change when choosing a view.

The ticker’s existing label now reads “LIVE DATA,” with a small 2.8-second pulse on its status dot. No extra badge is added. The indicator becomes static and reads “OFFLINE” when the browser loses connectivity, or “CHECK FAILED” when the most recent API check failed. The strip retains its explicit daily-check explanation; “live” does not claim streaming updates. Pause, hover, and reduced-motion preferences suppress the pulse.

## Linked same-title controls

In “Does the gap hold within a title?”, the title list includes only roles shared by at least two departments meeting the selected minimum. Selecting a title recalculates each minimum option’s department count and disables thresholds that would leave fewer than two departments. Selecting an available minimum updates the title list and chart while preserving the current title. Lowering the minimum reveals more titles. The option counts include only the departments and pay entries actually shown, excluding missing labels. A short explanation under each control, a live comparison summary, and a hidden-department count make the relationship visible. These controls affect only this chart; the separate department explorer remains independent. Source refreshes safely resolve an unavailable title, and an empty comparison offers a lower-minimum recovery action.

The live indicator now uses a nine-pixel bright sage dot with a soft seven-pixel expanding halo. Its cadence, offline/failure states, Pause control, and reduced-motion behavior remain unchanged.

## Key findings in the live brief

Two concise, labeled key findings travel with the existing update ticker: the citywide middle-half hourly-rate range and the department-median range within the largest eligible shared job title (at least five pay entries in each of at least two departments). Selection is based on group size, not the most dramatic gap. Counts and eligibility minimums accompany the title finding. The findings use the same current snapshot as the charts, recalculate after successful refreshes, and are independent of exploration filters. No extra chart or card section is added. “Read all updates” repeats the findings without motion and explains the title selection and comparison limits. Ticker duration adjusts to the amount of text, preserving a comfortable reading pace alongside the existing Pause and reduced-motion behavior.
