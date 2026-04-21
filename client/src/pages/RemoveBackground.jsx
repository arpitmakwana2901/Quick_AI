import { Eraser, Sparkles, Upload, Download } from 'lucide-react';
import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { removeBackground } from '@imgly/background-removal';

const RemoveBackground = () => {
    const [imageFile, setImageFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [processedImage, setProcessedImage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadingMsg, setLoadingMsg] = useState('');

    // File select thay tyare preview banavo
    const onFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setImageFile(file);
        setProcessedImage(null);
        setPreview(URL.createObjectURL(file));
    };

    const onSubmitHandler = async (e) => {
        e.preventDefault();

        if (!imageFile) {
            toast.error('Please select an image first');
            return;
        }

        setLoading(true);
        setProcessedImage(null);

        try {
            // ✅ Step 1: Browser ma j background remove karo
            setLoadingMsg('Removing background...');
            const imageUrl = URL.createObjectURL(imageFile);
            const resultBlob = await removeBackground(imageUrl);

            // ✅ Step 2: Blob ne base64 ma convert karo
            setLoadingMsg('Processing image...');
            const base64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(resultBlob);
            });

            // ✅ Step 3: Preview set karo
            setProcessedImage(base64);

            // ✅ Step 4: MongoDB ma save karva server ne moklo
            setLoadingMsg('Saving to database...');
            const { data } = await axios.post(
                `${import.meta.env.VITE_BASE_URL}/api/remove-background/save`,
                {
                    imageBase64: base64,
                    originalName: imageFile.name,
                }
            );

            if (data.success) {
                toast.success('Background removed and saved successfully!');
            } else {
                // Image show thashe pan save fail thyu
                toast.error('Image ready but failed to save: ' + data.message);
            }

        } catch (error) {
            console.error('Remove BG Error:', error);
            toast.error('Failed to remove background. Please try again.');
        } finally {
            setLoading(false);
            setLoadingMsg('');
        }
    };

    const handleDownload = () => {
        if (!processedImage) return;
        const a = document.createElement('a');
        a.href = processedImage;
        a.download = `removed-bg-${imageFile?.name?.split('.')[0] || 'image'}.png`;
        a.click();
    };

    return (
        <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>

            {/* ========== LEFT COL — Upload Form ========== */}
            <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'>
                <div className='flex items-center gap-3'>
                    <Sparkles className='w-6 text-[#FF4938]' />
                    <h1 className='text-xl font-semibold'>Background Removal</h1>
                </div>

                <p className='mt-6 text-sm font-medium'>Upload image</p>

                {/* File Input */}
                <label className='w-full mt-2 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-[#FF4938] transition-colors min-h-36 overflow-hidden'>
                    {preview ? (
                        <img src={preview} alt='Preview' className='w-full h-48 object-contain rounded-lg' />
                    ) : (
                        <div className='flex flex-col items-center gap-2 py-6 text-gray-400'>
                            <Upload className='w-8 h-8' />
                            <span className='text-sm'>Click to upload image</span>
                            <span className='text-xs'>JPG, PNG, WEBP supported</span>
                        </div>
                    )}
                    <input
                        onChange={onFileChange}
                        type='file'
                        accept='image/*'
                        className='hidden'
                        required
                    />
                </label>

                {imageFile && (
                    <p className='text-xs text-gray-500 mt-1 truncate'>
                        Selected: {imageFile.name}
                    </p>
                )}

                <button
                    type='submit'
                    disabled={loading || !imageFile}
                    className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#F6AB41] to-[#FF4938] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-opacity'
                >
                    {loading ? (
                        <>
                            <div className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin' />
                            {loadingMsg || 'Processing...'}
                        </>
                    ) : (
                        <>
                            <Eraser className='w-5' />
                            Remove Background
                        </>
                    )}
                </button>
            </form>

            {/* ========== RIGHT COL — Processed Image ========== */}
            <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>
                <div className='flex items-center gap-3'>
                    <Eraser className='w-5 h-5 text-[#FF4938]' />
                    <h1 className='text-xl font-semibold'>Processed Image</h1>
                    {processedImage && (
                        <button
                            type='button'
                            onClick={handleDownload}
                            className='ml-auto flex items-center gap-1 text-xs border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors'
                        >
                            <Download className='w-3.5 h-3.5' />
                            Download PNG
                        </button>
                    )}
                </div>

                <div className='flex-1 flex justify-center items-center mt-4'>
                    {loading ? (
                        <div className='flex flex-col items-center gap-4 text-gray-400'>
                            <div className='w-12 h-12 border-4 border-[#FF4938] border-t-transparent rounded-full animate-spin' />
                            <p className='text-sm'>{loadingMsg || 'Processing...'}</p>
                            <p className='text-xs text-center max-w-xs'>
                                First time may take a moment to load the AI model
                            </p>
                        </div>
                    ) : processedImage ? (
                        // Checkered background transparency show karva
                        <div
                            className='w-full rounded-lg overflow-hidden'
                            style={{
                                backgroundImage:
                                    'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
                                backgroundSize: '16px 16px',
                                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                                backgroundColor: '#f0f0f0',
                            }}
                        >
                            <img
                                src={processedImage}
                                alt='Background removed'
                                className='w-full h-auto object-contain max-h-80'
                            />
                        </div>
                    ) : (
                        <div className='text-sm flex flex-col items-center gap-5 text-gray-400'>
                            <Eraser className='w-9 h-9' />
                            <p className='text-center'>Upload an image and click "Remove Background" to get started</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default RemoveBackground;