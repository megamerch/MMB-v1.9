import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Package, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { SavedFile } from './EnhancedFileManager';

interface Order {
  id: string;
  order_number: string;
  created_at: string;
  status: string;
  total_amount: number;
}

interface AssignToOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFiles: SavedFile[];
  onAssignComplete: () => void;
}

const AssignToOrderModal: React.FC<AssignToOrderModalProps> = ({
  isOpen,
  onClose,
  selectedFiles,
  onAssignComplete
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && user) {
      loadOrders();
    }
  }, [isOpen, user]);

  const loadOrders = async () => {
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const { data, error: fetchError } = await supabase
        .from('orders')
        .select('id, order_number, created_at, status, total_amount')
        .eq('user_id', user.id)
        .eq('status', 'draft')
        .order('created_at', { ascending: false })
        .limit(10);

      if (fetchError) throw fetchError;

      setOrders(data || []);
    } catch (err) {
      console.error('Error loading orders:', err);
      setError('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNewOrder = () => {
    localStorage.setItem('pendingFilesForOrder', JSON.stringify(selectedFiles.map(f => f.id)));
    navigate('/orders/new');
    onClose();
  };

  const handleAssignToExistingOrder = async (orderId: string) => {
    try {
      setLoading(true);

      const { data: existingItems, error: fetchError } = await supabase
        .from('order_items')
        .select('file_id')
        .eq('order_id', orderId);

      if (fetchError) throw fetchError;

      const existingFileIds = new Set(existingItems?.map(item => item.file_id) || []);
      const newFiles = selectedFiles.filter(file => !existingFileIds.has(file.id));

      if (newFiles.length === 0) {
        setError('All selected files are already in this order');
        return;
      }

      const orderItems = newFiles.map(file => ({
        order_id: orderId,
        file_id: file.id,
        file_name: file.name,
        quantity: 1,
        unit_price: 0,
        total_price: 0
      }));

      const { error: insertError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (insertError) throw insertError;

      onAssignComplete();
      navigate('/orders/new');
      onClose();
    } catch (err) {
      console.error('Error assigning files to order:', err);
      setError('Failed to assign files to order');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[80vh] overflow-hidden shadow-xl">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">Assign to Order</h3>
            <p className="text-sm text-gray-600 mt-1">
              {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(80vh-160px)]">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <button
            onClick={handleCreateNewOrder}
            disabled={loading}
            className="w-full flex items-center justify-between p-4 bg-green-50 border-2 border-green-600 rounded-lg hover:bg-green-100 transition-colors mb-6 disabled:opacity-50"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                <Plus className="h-6 w-6 text-white" />
              </div>
              <div className="text-left">
                <div className="font-semibold text-gray-900">Create New Order</div>
                <div className="text-sm text-gray-600">Start a new order with selected files</div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-green-600" />
          </button>

          <div className="mb-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Or add to existing draft order:</h4>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Package className="h-12 w-12 mx-auto mb-3 text-gray-400" />
              <p>No draft orders found</p>
              <p className="text-sm mt-1">Create a new order to get started</p>
            </div>
          ) : (
            <div className="space-y-2">
              {orders.map((order) => (
                <button
                  key={order.id}
                  onClick={() => handleAssignToExistingOrder(order.id)}
                  disabled={loading}
                  className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-green-600 hover:bg-green-50 transition-colors disabled:opacity-50"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Package className="h-5 w-5 text-gray-600" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium text-gray-900">{order.order_number}</div>
                      <div className="text-sm text-gray-600">
                        {new Date(order.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssignToOrderModal;
