import React, { useState } from 'react';
import { Download, Loader2, CheckCircle, AlertCircle, Video } from 'lucide-react';

export default function VideoDownloader() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [fileName, setFileName] = useState('');

  const API_URL = 'http://localhost:3001/api';

  const detectPlatform = (url) => {
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'YouTube';
    if (url.includes('instagram.com')) return 'Instagram';
    if (url.includes('pinterest.com')) return 'Pinterest';
    if (url.includes('tiktok.com')) return 'TikTok';
    return 'Unknown';
  };

  const handleDownload = async () => {
    if (!url.trim()) {
      setError('Please enter a valid URL');
      return;
    }

    const platform = detectPlatform(url);
    if (platform === 'Unknown') {
      setError('Unsupported platform. Please use YouTube, Instagram, Pinterest, or TikTok links.');
      return;
    }

    setLoading(true);
    setError('');
    setDownloadUrl('');
    setFileName('');
    setStatus(`Detecting ${platform} video...`);
    setProgress(5);

    try {
      // Use EventSource for Server-Sent Events
      const eventSource = new EventSource(`${API_URL}/download?url=${encodeURIComponent(url)}`);
      
      // For POST request with SSE, we'll use fetch with streaming
      const response = await fetch(`${API_URL}/download`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === 'progress') {
                setProgress(data.progress);
                setStatus(data.status);
              } else if (data.type === 'complete') {
                setProgress(100);
                setStatus(data.status);
                setDownloadUrl(`http://localhost:3001${data.fileUrl}`);
                setFileName(data.fileName);
                
                setTimeout(() => {
                  setLoading(false);
                }, 1000);
              } else if (data.type === 'error') {
                setError(data.message);
                setLoading(false);
                setProgress(0);
              }
            } catch (e) {
              console.error('Failed to parse SSE data:', e);
            }
          }
        }
      }

    } catch (err) {
      console.error('Download error:', err);
      setError('Download failed. Please check if the server is running and try again.');
      setLoading(false);
      setProgress(0);
      setStatus('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !loading) {
      handleDownload();
    }
  };

  const resetForm = () => {
    setUrl('');
    setProgress(0);
    setStatus('');
    setDownloadUrl('');
    setFileName('');
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-red-500 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-12">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="bg-gradient-to-br from-purple-600 to-pink-500 p-4 rounded-full">
                <Video className="w-10 h-10 text-white" />
              </div>
            </div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              Video Downloader
            </h1>
            <p className="text-gray-600">
              Download videos from YouTube, Instagram, Pinterest & TikTok
            </p>
          </div>

          {/* Supported Platforms */}
          <div className="flex justify-center gap-4 mb-6 flex-wrap">
            {['YouTube', 'Instagram', 'Pinterest', 'TikTok'].map((platform) => (
              <span
                key={platform}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium"
              >
                {platform}
              </span>
            ))}
          </div>

          {/* Input Section */}
          <div className="space-y-4">
            <div className="relative">
              <input
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setError('');
                }}
                onKeyPress={handleKeyPress}
                placeholder="Paste video URL here..."
                disabled={loading}
                className="w-full px-6 py-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-purple-500 text-lg disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors"
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            {/* Download Button */}
            {!downloadUrl && (
              <button
                onClick={handleDownload}
                disabled={loading || !url.trim()}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-500 text-white py-4 rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download className="w-6 h-6" />
                    Download Video
                  </>
                )}
              </button>
            )}

            {/* Progress Section */}
            {loading && (
              <div className="space-y-3 mt-6">
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>{status}</span>
                  <span className="font-semibold">{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-purple-600 to-pink-500 h-full rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Success Message with Download Link */}
            {downloadUrl && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
                  <CheckCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">Video downloaded successfully!</span>
                </div>
                
                <div className="flex gap-2">
                  <a
                    href={downloadUrl}
                    download
                    className="flex-1 bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5" />
                    Save Video
                  </a>
                  <button
                    onClick={resetForm}
                    className="px-6 bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-300 transition-colors"
                  >
                    New Download
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer Note */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-center text-sm text-gray-500">
              Powered by yt-dlp • Supports multiple video formats and qualities
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}