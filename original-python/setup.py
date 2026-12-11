# Original Python setup and data loading.
# Dataset download commands are omitted; provide the two CSV files locally.
import os
from urllib.request import urlretrieve
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
import warnings
warnings.filterwarnings('ignore')
from sklearn.neural_network import MLPClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.cluster import KMeans
from sklearn import metrics, tree
from sklearn.model_selection import train_test_split
from imblearn.over_sampling import SMOTE
from scipy.signal import savgol_filter
from sklearn.metrics import classification_report
from sklearn.metrics import accuracy_score, ConfusionMatrixDisplay, precision_score, recall_score, f1_score
from sklearn.preprocessing import MinMaxScaler, StandardScaler, RobustScaler, normalize
import tensorflow as tf
from tensorflow.keras.models import Sequential, load_model
from tensorflow.keras.layers import Input, Dense, Activation, Dropout, Flatten, Conv1D, Conv2D, MaxPooling1D, MaxPooling2D, BatchNormalization
from tensorflow.keras.losses import categorical_crossentropy
from tensorflow.keras.regularizers import l2
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
from tensorflow.keras.optimizers import Adam, SGD
from tensorflow.keras.utils import to_categorical

# Place exoTrain.csv and exoTest.csv in your working directory.
# Automatic dataset downloading is omitted here; data loading matches the original.
df_train = pd.read_csv('exoTrain.csv')
df_train['LABEL'] = df_train['LABEL'] - 1
df_test = pd.read_csv('exoTest.csv')
df_test['LABEL'] = df_test['LABEL'] - 1

def plot_graphs(history, best):
    plt.figure(figsize=[10,4])
    plt.subplot(121)
    plt.plot(history.history['accuracy'])
    plt.plot(history.history['val_accuracy'])
    plt.title('model accuracy across training\n best accuracy of %.02f'%best[1])
    plt.ylabel('accuracy')
    plt.xlabel('epoch')
    plt.legend(['train', 'test'], loc='upper left')
    plt.subplot(122)
    plt.plot(history.history['loss'])
    plt.plot(history.history['val_loss'])
    plt.title('model loss across training\n best loss of %.02f'%best[0])
    plt.ylabel('loss')
    plt.xlabel('epoch')
    plt.legend(['train', 'test'], loc='upper left')
    plt.show()

def analyze_results(model, X_train, y_train, X_test, y_test):
    # Same original evaluation logic; training/testing blocks combined in a loop.
    print('-------------------------------------------')
    print('Model Results')
    for title, features, labels in [('Training', X_train, y_train), ('Testing', X_test, y_test)]:
        print(title + ':')
        if isinstance(model, tf.keras.Sequential):
            predictions = model.predict(features)
            predictions = (predictions > 0.5)
            cm = confusion_matrix(labels, predictions)
            df_cm = pd.DataFrame(cm, index=[0, 1], columns=[0, 1])
            plt.figure()
            sns.heatmap(df_cm, annot=True, cmap='Blues', fmt='g')
            plt.title('Confusion Matrix - ' + title + ' Data')
            plt.ylabel('True label')
            plt.xlabel('Predicted label')
            plt.show()
        else:
            ConfusionMatrixDisplay.from_estimator(model, features, labels)
            plt.show()

X_train = df_train.drop('LABEL', axis=1)
y_train = df_train['LABEL']
X_test = df_test.drop('LABEL', axis=1)
y_test = df_test['LABEL']
