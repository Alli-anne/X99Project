
const DATABASE_NAME = 'easy-design-images';
const STORE_NAME = 'uploaded-images';
const DATABASE_VERSION = 1;

export async function clearUploadedImages() {
    const database = await openImageDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite');
        transaction.objectStore(STORE_NAME).clear();
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onerror = transaction.onabort = () => { database.close(); reject(transaction.error); };
    });
}

// Open the image database.
function openImageDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(
            DATABASE_NAME,
            DATABASE_VERSION
        );

        request.onupgradeneeded = () => {

            const database = request.result;

            if (!database.objectStoreNames.contains(STORE_NAME)) {
                database.createObjectStore(STORE_NAME);
            }

        };

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };

    });

}


// Save an uploaded image file.
export async function saveUploadedImage(key, file) {

    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {

        const transaction = database.transaction(
            STORE_NAME,
            'readwrite'
        );

        transaction.objectStore(STORE_NAME).put(file, key);

        transaction.oncomplete = () => {
            database.close();
            resolve();
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };

        transaction.onabort = () => {
            database.close();
            reject(transaction.error);
        };

    });

}


// Retrieve an uploaded image file.
export async function getUploadedImage(key) {

    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {

        const transaction = database.transaction(
            STORE_NAME,
            'readonly'
        );

        const request = transaction
            .objectStore(STORE_NAME)
            .get(key);

        request.onsuccess = () => {

            database.close();
            resolve(request.result || null);

        };

        request.onerror = () => {

            database.close();
            reject(request.error);

        };

    });

}

export async function getAllUploadedImages() {
    const database = await openImageDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            STORE_NAME,
            'readonly'
        );

        const store = transaction.objectStore(STORE_NAME);
        const request = store.openCursor();
        const images = [];

        request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) {
                images.push({
                    key: cursor.key,
                    file: cursor.value
                });

                cursor.continue();
            } else {
                resolve(images);
            }
        };

        request.onerror = () => {
            reject(request.error);
        };

        transaction.oncomplete = () => {
            database.close();
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };

    });

}


// Remove an uploaded image from storage.
export async function deleteUploadedImage(key) {

    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {

        const transaction = database.transaction(
            STORE_NAME,
            'readwrite'
        );

        transaction.objectStore(STORE_NAME).delete(key);

        transaction.oncomplete = () => {
            database.close();
            resolve();
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };

    });

}
