# Original Python workflow

This folder contains the original Python notebook material shared for this project. It is separate from the JavaScript conversion that runs the website.

| Section | Files |
| --- | --- |
| Setup and data loading | [setup.py](setup.py) |
| Data exploration | [Notebook 1 export](source-exports/01_data_exploration.txt) |
| Classification and preprocessing experiments | [Notebook 2 export](source-exports/02_classification_and_preprocessing.txt) |
| Preprocessing helpers | [preprocessing.py](preprocessing.py) and [preprocess_data.py](preprocess_data.py) |
| CNN architecture and training | [cnn_training.py](cnn_training.py) |
| Evaluation | [evaluation.py](evaluation.py) |
| Saving the model in Colab | [save_model_colab.py](save_model_colab.py) |
| Complete supplied neural network export | [Notebook 3 export](source-exports/03_neural_networks.txt) |
| Original trained model | [cnn.keras](../cnn.keras) |

The source exports are preserved exactly as supplied, including notebook instructions, placeholders and outputs. The Python files collect visible code excerpts by purpose, with import statements added where indicated. The separately supplied setup code is organized in setup.py, with dataset downloads omitted and the repeated evaluation blocks combined into a loop. They retain notebook variables and should be run in the notebook's execution order after its setup cells.

Some collapsed cells were absent from the supplied text exports. These files document the available original code, rather than recreating missing cells. The CNN shown in the notebook export is a training example; the saved model is the authoritative architecture and weights for the deployed model. Inspect it with `model.summary()` after loading it.

The preprocessing order is Fourier magnitude, Savitzky-Golay smoothing, L2 normalization, then robust scaling. SMOTE balances the training data only. Fit the robust scaler on the training data and reuse it for predictions.

These files are reference material. Vercel continues serving the browser website; no Python API or build step is introduced.
