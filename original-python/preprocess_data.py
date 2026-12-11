# Original preprocessing sequence supplied separately in chat.
# Run after loading X_train, X_test and y_train from the notebook setup.
from preprocessing import fourier, savgol, norm, robust, smote

fourier_X_train, fourier_X_test = fourier(X_train, X_test)
savgol_X_train, savgol_X_test = savgol(fourier_X_train, fourier_X_test)
norm_X_train, norm_X_test = norm(savgol_X_train,savgol_X_test)
robust_X_train, robust_X_test = robust(norm_X_train, norm_X_test)
smote_X_train,smote_y_train = smote(robust_X_train, y_train)
