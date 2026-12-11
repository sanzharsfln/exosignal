# ExoSignal design review

Check all accessible references and the build in the same browser. Use a 1,250 × 710 desktop view and a 390 × 844 mobile view for the build. Use the reference sites for composition, readability, and interaction. Use the product checks below to guard against losing behavior in a visual rewrite.

| Reference | What to compare | Outcome |
| --- | --- | --- |
| [Analog Atlas](https://analog-atlas-five.vercel.app/) | Title, astronomical scene, immediate controls, section transition | Primary reference. ExoSignal pairs a compact simulator with its orbit and places the full Kepler workbench in the following section. |
| [Kushagra Behl](https://kushagrabehl.vercel.app/) | Typography hierarchy, immersive imagery, intentional motion | Secondary reference. Large text and one prominent visual anchor informed the hero. ExoSignal motion has physical meaning and an explicit pause control. |
| [Second Kushagra URL](https://kushagre-behl.vercel.app/) | Same criteria when available | Vercel returned DEPLOYMENT_NOT_FOUND. Leave unscored. |

## Repeatable gates

- **Hierarchy** · At desktop size, read the title, subtitle, and simulator without scrolling. The light curve entry point should be visible at the bottom of the hero.
- **Scene** · The planet stays inside the telescope frame throughout the orbit. Pointer movement shifts the view. The camera toggles between telescope and drag-to-rotate orbit views.
- **Cause and effect** · Jump to mid-transit with the default settings and read 97.44% relative brightness. At 65° inclination the transit disappears and brightness reads 100%. Playback can be paused and stays paused while scrubbing.
- **Handoff** · Analysis starts with a measured light curve and labeled selectors. Check five positive and five negative samples, run a detection, and compare the stated label with the displayed result.
- **Mobile** · Stack the hero, scene, simulator, and analysis controls without horizontal overflow. Keep the sample buttons readable in both groups.
- **CSV** · Upload a downloaded sample. Its prediction should reproduce the same model score. Invalid CSVs should produce a readable error while preserving the current data.

## Review record

December 10 update: switched the interface to navy, turquoise and white while retaining the orange star. Removed the hero caption, redundant helper copy and mini planet catalog. Rewrote the method section from the supplied presentation, including automatic preprocessing and the four exact inference preprocessing steps. Desktop and 390 x 844 mobile checks passed. Dragging the chart narrowed the visible range to approximately 600–1,800; Reset zoom restored 0–3,196. Results showed 65.8% for test star 004 and 5.9% for 006 with the requested labels. A browser integration check uploaded reverse-ordered time/flux data, sorted it, displayed days and reproduced 65.8%; invalid-length input hid the previous result and showed the expected error. All ten reference predictions remain within 0.000001 of TensorFlow.

The first pass exposed compressed headline spacing, a desktop call to action near the fold, and a planet that left the telescope frame. The second pass widened the lettering, shortened the hero, and kept the planet visible. The mobile sample groups now stack in two rows. Browser checks reproduced 97.44% at mid-transit and 100.00% at the lowest inclination. The model returned 0.658 for test star 004 and 0.059 for test star 010. All ten sample scores matched their TensorFlow references within 0.000001. The unavailable reference prevents a full three-site comparison.

Latest refinement: default 3D orbit, full-hero sky, softer telescope glow, rounded limb-darkened transit. Default mid-transit brightness is now 96.60%. Axis labels are Flux and Time. Magnifier buttons zoom about the center, dragging pans within the full data range, and Reset zoom restores the complete curve. Results refer to host stars with inline percentages labeled Likelihood. Softmax diagnostics confirmed repeated scores arise from saturated hidden activations in the saved model; weights remain unchanged.
