# Original Google Colab model-saving cell.
from google.colab import drive
import os
import zipfile

drive.mount('/content/gdrive')
save_path = "/content/gdrive/My Drive/cnn_exoplanets.zip"

if not os.path.exists('cnn'): os.mkdir('cnn')
tf.keras.models.save_model(model,'cnn/cnn.keras')

def zipdir(path, ziph):
    for root, dirs, files in os.walk(path):
        for file in files:
            ziph.write(os.path.join(root, file))


zipf = zipfile.ZipFile(save_path, 'w', zipfile.ZIP_DEFLATED)
zipdir('cnn', zipf)
zipf.close()
