# ExoSignal

**Exoplanet detection using machine learning and transit photometry.**

[Explore the website →](https://exosignal.vercel.app/)

![A planet crossing its star creates a dip in the light curve](docs/transit.svg)

ExoSignal pairs an interactive 3D transit simulator with a trained neural network. Explore a planet’s orbit, see how it changes the star’s brightness, then analyze example Kepler observations or upload your own light curve CSV.

## How it works

A light curve records a star’s brightness over time. A planet passing in front of its star blocks some light and creates a dip. Repeated dips can point to a planet in orbit. This is **transit photometry**.

Uploaded flux is automatically preprocessed before a **1D convolutional neural network (CNN)** analyzes it:


```mermaid
flowchart TD
    A["Flux data"] --> B["Fourier transform"]
    B --> C["Savitzky–Golay smoothing"]
    C --> D["L2 normalization"]
    D --> E["Robust scaling"]
    E --> F["1D CNN"]
    F --> G["Model score"]
```

The model was trained on NASA Kepler light curves, with SMOTE used to balance the training classes. A score above **0.5** classifies a star as likely to have an exoplanet. The score is an estimate, not a calibrated probability or confirmation of a planet.

## Results

| Test examples | Accuracy | Exoplanets detected | False positives | Missed exoplanets |
| --- | --- | --- | --- | --- |
| 570 | 99.5% | 5 / 5 | 3 | 0 |

These are results on the project’s test set, which was also used for validation during training.

## Try it

Choose an example or upload a CSV containing **3,197 flux measurements**, either as a row, a column, or time and flux columns. ExoSignal handles preprocessing and runs the model in your browser.

Built with **JavaScript, Three.js and uPlot**. Serve the project folder with any static web server to run it locally. Run `node test.mjs` to check the browser inference implementation against saved TensorFlow reference outputs.

## Original Keras model

[`cnn.keras`](cnn.keras) is the original trained model, preserved alongside the browser conversion in `model.json`. Load it in Python with TensorFlow:

```python
from tensorflow.keras.models import load_model

model = load_model("cnn.keras", compile=False)
model.summary()
```

For predictions, apply the same Fourier transform, Savitzky-Golay smoothing, L2 normalization and training-fitted robust scaling used by the website. The Keras file contains the trained network; preprocessing runs separately.
## Original Python code

The [original Python workflow](original-python/) is organized into preprocessing, CNN training, evaluation and model saving, alongside the complete supplied notebook text exports for data exploration and model comparisons. This is the original Python material, separate from the browser conversion. See that folder's README for execution context and which cells were available in the exports.