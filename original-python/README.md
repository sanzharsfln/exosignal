# Original Python workflow

The original Python workflow and trained Keras model are organized here. The website runs a separate JavaScript conversion for browser inference.

| Section | Files |
| --- | --- |
| Setup and data loading | [setup.py](setup.py) |
| Preprocessing | [preprocessing.py](preprocessing.py), [preprocess_data.py](preprocess_data.py) |
| CNN training | [cnn_training.py](cnn_training.py) |
| Evaluation | [evaluation.py](evaluation.py) |
| Original trained model | [cnn.keras](cnn.keras) |

Preprocessing applies Fourier magnitude, Savitzky-Golay smoothing, L2 normalization and robust scaling. SMOTE balances the training data only. Fit the robust scaler on the training data and reuse it for predictions.

Place `exoTrain.csv` and `exoTest.csv` in your working directory. Training and evaluation use variables established by setup and preprocessing. The training script contains an example architecture; the saved model contains the architecture and weights used by the website.

Load the original trained model from the repository root:

```python
from tensorflow.keras.models import load_model

model = load_model("original-python/cnn.keras", compile=False)
model.summary()
```

Apply preprocessing separately before calling `model.predict()`.
