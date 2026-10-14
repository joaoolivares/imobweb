'use client';

import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function CampaignQRCodePage() {
  const { id } = useParams<{ id: string }>();
  const [qrCode, setQrCode] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Campaign ID not provided');
      setLoading(false);
      return;
    }

    const fetchQRCode = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${id}/qrcode`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to generate QR code');
        }

        const data = await response.json();
        setQrCode(data);
      } catch (err: any) {
        setError(err?.message ?? 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchQRCode();
  }, [id]);

  const handleDownload = () => {
    if (!qrCode?.imageDataUrl) return;
    const link = document.createElement('a');
    link.href = qrCode.imageDataUrl;
    link.download = `qr-code-campaign-${id}.png`;
    link.click();
  };

  const handlePrint = () => {
    if (!qrCode?.imageDataUrl) return;
    const printWindow = window.open('', '_blank');
    printWindow?.document.write(`
      <html>
        <head>
          <title>QR Code for Campaign</title>
          <style>
            body { display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
            img { max-width: 80%; height: auto; }
          </style>
        </head>
        <body>
          <img src="${qrCode.imageDataUrl}" alt="QR Code" />
        </body>
      </html>
    `);
    printWindow?.document.close();
    printWindow?.focus();
    printWindow?.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[20vh]">
        Generating QR code...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md">
        <p>{error}</p>
      </div>
    );
  }

  if (!qrCode) {
    return (
      <div className="text-center py-12">QR code not available.</div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h1 className="text-2xl font-bold mb-6">Campaign QR Code</h1>

          <div className="space-y-6">
            <div className="text-center">
              <img
                src={qrCode.imageDataUrl}
                alt="QR Code"
                className="w-48 h-48 mx-auto"
              />
            </div>

            <div className="space-y-4 text-center">
              <p className="text-lg font-medium">Scan to view campaign details</p>
              <p className="text-muted-foreground">
                This QR code links to the campaign's public page
              </p>
            </div>

            <div className="flex justify-center space-x-4">
              <Button
                onClick={handleDownload}
                variant="outline"
              >
                Download QR Code
              </Button>
              <Button
                onClick={handlePrint}
                variant="outline"
              >
                Print QR Code
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}