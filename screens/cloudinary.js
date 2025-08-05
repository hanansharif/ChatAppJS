export const uploadImageToCloudinary = async (imageUri) => {
    try {
        const data = new FormData();
        data.append('file', {
            uri: imageUri,
            type: 'image/jpeg',
            name: 'profile.jpg',
        });
        data.append('upload_preset', 'ml_default');

        const response = await fetch('https://api.cloudinary.com/v1_1/durt06inx/image/upload', {
            method: 'POST',
            body: data,
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'multipart/form-data',
            },
        });

        const result = await response.json();
        if (!response.ok || !result.secure_url) {
            throw new Error(result.error?.message || 'Image upload failed');
        }
        return result.secure_url;
    } catch (error) {
        console.error('Upload Error:', error);
        throw error;
    }
};