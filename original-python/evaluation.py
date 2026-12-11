# Original evaluation excerpt; requires the notebook helper functions and trained model.
performance = model.evaluate(cnn_preprocess_X_test, cnn_preprocess_y_test, batch_size=batch_size)
plot_graphs(history, performance)

##############
analyze_results(model=model, X_train=cnn_smote_X_train, y_train=cnn_smote_y_train, X_test=cnn_preprocess_X_test, y_test=cnn_preprocess_y_test)
##############
