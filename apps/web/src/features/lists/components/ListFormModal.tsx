import React, { useState, useEffect } from 'react';
import type { CreateListInput, ListResponse, ListVisibility } from '@health-tracker/shared';
import { X, Lock, Globe, Star } from 'lucide-react';

interface ListFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateListInput) => void;
  initialData?: ListResponse | null;
  isSubmitting?: boolean;
}

export function ListFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isSubmitting = false,
}: ListFormModalProps) {
  const [title, setTitle] = useState('');
  const [visibility, setVisibility] = useState<ListVisibility>('personal');
  const [notes, setNotes] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setVisibility(initialData.visibility);
      setNotes(initialData.notes ?? '');
      setIsFeatured(initialData.isFeatured);
    } else {
      setTitle('');
      setVisibility('personal');
      setNotes('');
      setIsFeatured(false);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSubmit({
      title: title.trim(),
      visibility,
      notes: notes.trim(),
      isFeatured,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800 text-gray-900 dark:text-gray-100">
        <div className="flex items-center justify-between border-b pb-3 dark:border-gray-700">
          <h2 className="text-lg font-bold">
            {initialData ? 'Editar Lista' : 'Nova Lista Personalizada'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Título da Lista</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Compras de Mercado, Mala de Viagem..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Visibilidade</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVisibility('personal')}
                className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 text-sm font-medium transition ${
                  visibility === 'personal'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
              >
                <Lock className="h-4 w-4" />
                Pessoal
              </button>
              <button
                type="button"
                onClick={() => setVisibility('public')}
                className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 text-sm font-medium transition ${
                  visibility === 'public'
                    ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
              >
                <Globe className="h-4 w-4" />
                Pública
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Anotações / Descrição (Markdown)
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Suporta texto com **negrito**, *itálico*, listas (- item)..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700 font-mono text-xs"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isFeatured"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="isFeatured" className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
              <Star className={`h-4 w-4 ${isFeatured ? 'fill-amber-400 text-amber-400' : 'text-gray-400'}`} />
              Destacar esta lista no topo e na Home
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : initialData ? 'Salvar Alterações' : 'Criar Lista'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
