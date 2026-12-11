# Original CNN training excerpt from the supplied notebook export.
# Run after the notebook setup and preprocessing cells.
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Input, Conv1D, MaxPooling1D, Flatten, Dense

# Create a CNN model (will train later)

model = Sequential()
model.add(Input(shape=(3197, 1)))

cnn_layer_1 = Conv1D(8, 5, activation='relu', padding='same')
cnn_layer_2 = MaxPooling1D(pool_size=4, strides=4, padding='same')
cnn_layer_3 = Conv1D(16, 3, activation='relu', padding='same')
cnn_layer_4 = MaxPooling1D(pool_size=4, strides=4, padding='same')
cnn_layer_5 = Flatten()
cnn_layer_6 = Dense(1, activation='sigmoid')

# then we add a "Dense" (i.e. fully connected) layer
model.add(cnn_layer_1) # for the first layer we specify the input dimensions
model.add(cnn_layer_2)
model.add(cnn_layer_3)
model.add(cnn_layer_4)
model.add(cnn_layer_5)
model.add(cnn_layer_6)
# we end by defining the output layer, which has the number of dimensions of the predictions we're making
# model.add(Dense(1, activation='sigmoid'))
# we finalize the model by "compiling" it and defining some other hyperparameters
model.compile(loss='binary_crossentropy', optimizer='adam', metrics=['accuracy'])

# Train and analyze the model

# Train the model, see accuracies, and analyze the results

#######TODO#########

#training the model
batch_size = 64
epochs = 20
validation_data = (cnn_preprocess_X_test, cnn_preprocess_y_test)
verbose = 1
shuffle = True

history = model.fit(cnn_smote_X_train, cnn_smote_y_train, batch_size=batch_size, epochs=epochs, verbose=verbose,
                            validation_data=validation_data, shuffle=shuffle)

####################
