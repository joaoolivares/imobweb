'use client';

import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils';

type CampaignBlockType =
  | 'HERO'
  | 'TEXTO'
  | 'VEÍCULOS'
  | 'GRID'
  | 'BANNER'
  | 'CTA'
  | 'CONTATO'
  | 'FOOTER';

interface CampaignBlock {
  id: string;
  type: CampaignBlockType;
  position: number;
  config: Record<string, any>;
}

interface Campaign {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  startAt: Date;
  endAt: Date;
  status: string;
  coverImage: string | null;
  blocks: CampaignBlock[];
}

export default function CampaignBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [blocks, setBlocks] = useState<CampaignBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddBlockModal, setShowAddBlockModal] = useState(false);
  const [selectedBlockType, setSelectedBlockType] = useState<CampaignBlockType | null>(null);
  const [blockConfigs, setBlockConfigs] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!id) {
      setError('Campaign ID not provided');
      setLoading(false);
      return;
    }

    const fetchCampaign = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${id}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch campaign');
        }

        const data = await response.json();
        setCampaign(data);
        setBlocks(data.blocks || []);
      } catch (err: any) {
        setError(err?.message ?? 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchCampaign();
  }, [id]);

  const handleAddBlock = () => {
    setShowAddBlockModal(true);
  };

  const handleCloseAddBlockModal = () => {
    setShowAddBlockModal(false);
    setSelectedBlockType(null);
    setBlockConfigs({});
  };

  const handleBlockTypeChange = (type: CampaignBlockType) => {
    setSelectedBlockType(type);
    // Initialize default config for the block type
    setBlockConfigs(getDefaultConfig(type));
  };

  const handleConfigChange = (field: string, value: any) => {
    setBlockConfigs(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveBlock = async () => {
    if (!selectedBlockType) return;

    const newBlock: CampaignBlock = {
      id: crypto.randomUUID(),
      type: selectedBlockType,
      position: blocks.length, // add at the end
      config: blockConfigs,
    };

    setBlocks(prev => [...prev, newBlock]);
    setShowAddBlockModal(false);
    setSelectedBlockType(null);
    setBlockConfigs({});
  };

  const handleRemoveBlock = (blockId: string) => {
    setBlocks(prev => prev.filter(block => block.id !== blockId));
    // Reindex positions
    setBlocks(prev =>
      prev.map((block, index) => ({
        ...block,
        position: index,
      }))
    );
  };

  const handleBlockConfigUpdate = (blockId: string, newConfig: Record<string, any>) => {
    setBlocks(prev =>
      prev.map(block =>
        block.id === blockId ? { ...block, config: newConfig } : block
      )
    );
  };

  const handleDragStart = (e: React.DragEvent, blockId: string) => {
    e.dataTransfer.setData('text/plain', blockId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId === targetBlockId) return;

    setBlocks(prev => {
      const sourceIndex = prev.findIndex(b => b.id === sourceId);
      const targetIndex = prev.findIndex(b => b.id === targetBlockId);
      if (sourceIndex === -1 || targetIndex === -1) return prev;

      const newBlocks = Array.from(prev);
      const [movedBlock] = newBlocks.splice(sourceIndex, 1);
      newBlocks.splice(targetIndex, 0, movedBlock);

      // Reindex positions
      return newBlocks.map((block, index) => ({
        ...block,
        position: index,
      }));
    });
  };

  const handleSaveCampaign = async () => {
    if (!campaign) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${campaign.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blocks: blocks,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save campaign');
      }

      alert('Campaign saved successfully');
    } catch (err: any) {
      setError(err?.message ?? 'Unknown error');
    }
  };

  const getDefaultConfig = (type: CampaignBlockType): Record<string, any> => {
    switch (type) {
      case 'HERO':
        return {
          title: 'Hero Title',
          subtitle: 'Hero Subtitle',
          backgroundImage: '',
          ctaText: 'Call to Action',
          ctaUrl: '#',
        };
      case 'TEXTO':
        return {
          title: 'Text Title',
          content: 'Enter your text here...',
        };
      case 'VEÍCULOS':
        return {
          title: 'Featured Vehicles',
          vehicleCount: 3,
          showPrice: true,
        };
      case 'GRID':
        return {
          columns: 2,
          items: [
            { id: '1', content: 'Item 1' },
            { id: '2', content: 'Item 2' },
          ],
        };
      case 'BANNER':
        return {
          title: 'Banner Title',
          backgroundImage: '',
          buttonText: 'Learn More',
          buttonUrl: '#',
        };
      case 'CTA':
        return {
          title: 'Call to Action',
          description: 'Enter your CTA description here.',
          buttonText: 'Action Button',
          buttonUrl: '#',
        };
      case 'CONTATO':
        return {
          title: 'Contact Us',
          phone: '(11) 99999-9999',
          email: 'contato@exemplo.com',
          address: 'Rua Exemplo, 123',
        };
      case 'FOOTER':
        return {
          copyright: '© 2026 RevendaWebCar. Todos os direitos reservados.',
          links: [
            { label: 'Home', url: '/' },
            { label: 'About', url: '/about' },
          ],
        };
      default:
        return {};
    }
  };

  const renderBlockPreview = (block: CampaignBlock) => {
    switch (block.type) {
      case 'HERO':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4">
            <h2 className="text-2xl font-bold mb-2">{block.config.title}</h2>
            <p className="text-lg mb-4">{block.config.subtitle}</p>
            <div className="h-48 bg-gray-200 flex items-center justify-center">
              Background Image
            </div>
            <Button variant="outline" className="mt-2">
              {block.config.ctaText}
            </Button>
          </div>
        );
      case 'TEXTO':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4">
            <h2 className="text-xl font-bold mb-2">{block.config.title}</h2>
            <p>{block.config.content}</p>
          </div>
        );
      case 'VEÍCULOS':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4">
            <h2 className="text-xl font-bold mb-2">{block.config.title}</h2>
            <div className="grid gap-4">
              {Array.from({ length: block.config.vehicleCount || 3 }).map((_, i) => (
                <div key={i} className="border p-4 rounded">
                  <div className="h-32 bg-gray-200 mb-2">Vehicle Image</div>
                  <h3 className="font-bold">Car Model {i + 1}</h3>
                  {block.config.showPrice && (
                    <p className="mt-2">R$ 50.000</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      case 'GRID':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4">
            <h2 className="text-xl font-bold mb-2">Grid Section</h2>
            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${block.config.columns || 2}, 1fr)` }}>
              {block.config.items.map((item: any) => (
                <div key={item.id} className="border p-4 rounded">
                  {item.content}
                </div>
              ))}
            </div>
          </div>
        );
      case 'BANNER':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4">
            <h2 className="text-xl font-bold mb-2">{block.config.title}</h2>
            <div className="h-32 bg-gray-200 flex items-center justify-center mb-4">
              Background Image
            </div>
            <Button variant="outline">
              {block.config.buttonText}
            </Button>
          </div>
        );
      case 'CTA':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4 text-center">
            <h2 className="text-xl font-bold mb-2">{block.config.title}</h2>
            <p className="mb-4">{block.config.description}</p>
            <Button variant="outline">
              {block.config.buttonText}
            </Button>
          </div>
        );
      case 'CONTATO':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4">
            <h2 className="text-xl font-bold mb-2">{block.config.title}</h2>
            <p>Phone: {block.config.phone}</p>
            <p>Email: {block.config.email}</p>
            <p>Address: {block.config.address}</p>
          </div>
        );
      case 'FOOTER':
        return (
          <div className="p-6 bg-gray-50 rounded-lg mb-4 text-center">
            <p className="mb-2">{block.config.copyright}</p>
            <div className="flex justify-center space-x-4">
              {block.config.links.map((link: any) => (
                <a key={link.url} href={link.url} className="text-muted-foreground hover:underline">
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        );
      default:
        return <div className="p-6 bg-gray-50 rounded-lg mb-4">Unknown block type</div>;
    }
  };

  const renderBlockEditor = (block: CampaignBlock) => {
    // For simplicity, we'll just show a placeholder editor
    // In a real implementation, we would have a form for each block type
    return (
      <div className="p-4 border rounded-lg mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="font-bold">{block.type}</span>
          <Button variant="ghost" size="sm" onClick={() => handleRemoveBlock(block.id)}>
            Remove
          </Button>
        </div>
        <div className="space-y-2">
          {/* We'll create a simple form for each block type */}
          {/* For brevity, we'll just show a JSON editor */}
          <pre className="text-xs bg-gray-50 p-2 rounded">{JSON.stringify(block.config, null, 2)}</pre>
          {/* In a real app, replace with proper form fields */}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[20vh]">
        Loading campaign...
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

  if (!campaign) {
    return (
      <div className="text-center py-12">Campaign not found.</div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Campaign Builder: {campaign.name}</h1>
          <div className="flex space-x-3">
            <Button onClick={handleAddBlock} variant="outline">
              Add Block
            </Button>
            <Button onClick={handleSaveCampaign}>
              Save Campaign
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {showAddBlockModal && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-96 max-w-md">
              <h2 className="text-xl font-bold mb-4">Add New Block</h2>
              <div className="space-y-4">
                {[ 'HERO', 'TEXTO', 'VEÍCULOS', 'GRID', 'BANNER', 'CTA', 'CONTATO', 'FOOTER' ].map((type) => (
                  <Button
                    key={type}
                    onClick={() => handleBlockTypeChange(type as CampaignBlockType)}
                    variant={selectedBlockType === type ? 'outline' : 'ghost'}
                    className="w-full text-left"
                  >
                    {type}
                  </Button>
                ))}
              </div>
              {selectedBlockType && (
                <>
                  <div className="mt-4">
                    <h3 className="font-bold mb-2">Block Configuration</h3>
                    {/* Simple config editor for demonstration */}
                    {Object.entries(blockConfigs).map(([key, value]) => (
                      <div key={key} className="mb-2">
                        <label className="block text-sm font-medium mb-1">{key}</label>
                        <input
                          type="text"
                          value={value ?? ''}
                          onChange={(e) => handleConfigChange(key, e.target.value)}
                          className="w-full border rounded px-2 py-1"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex justify-end space-x-3">
                    <Button variant="ghost" onClick={handleCloseAddBlockModal}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveBlock}>
                      Add Block
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className="mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Block List (Sidebar) */}
            <aside className="lg:col-span-1">
              <h2 className="text-lg font-bold mb-4">Available Blocks</h2>
              <div className="space-y-2">
                {[ 'HERO', 'TEXTO', 'VEÍCULOS', 'GRID', 'BANNER', 'CTA', 'CONTATO', 'FOOTER' ].map((type) => (
                  <div
                    key={type}
                    draggable
                    onDragStart={(e) => handleDragStart(e, type as string)}
                    className="p-3 border rounded cursor-move bg-white hover:bg-gray-50"
                  >
                    <span className="font-medium">{type}</span>
                  </div>
                ))}
              </div>
            </aside>

            {/* Block Editor */}
            <section className="lg:col-span-2">
              <h2 className="text-lg font-bold mb-4">Page Structure</h2>
              <div className="space-y-4">
                {blocks.map((block) => (
                  <div
                    key={block.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, block.id)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, block.id)}
                    className="p-4 border rounded cursor-move bg-white"
                  >
                    {renderBlockEditor(block)}
                  </div>
                ))}
              </div>
            </section>

            {/* Preview */}
            <section className="lg:col-span-3">
              <h2 className="text-lg font-bold mb-4">Preview</h2>
              <div className="space-y-4">
                {blocks.map((block) => (
                  <div key={block.id} className="border rounded overflow-hidden">
                    {renderBlockPreview(block)}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}