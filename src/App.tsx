import React, { useCallback, useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import BroadcastAlertModal from './components/BroadcastAlertModal';
import Dashboard from './pages/Dashboard';
import EmergencyFinder from './pages/EmergencyFinder';
import SellerInventory from './pages/SellerInventory';
import OrderTracker from './pages/OrderTracker';
import PilotAnalytics from './pages/PilotAnalytics';
import { ToastProvider, useToast } from './contexts/ToastContext';
import {
  Category,
  DispatchOrder,
  LineDownAlert,
  NetworkPayload,
  Part,
  Zone,
} from './types/sparelink';
import {
  fetchAlerts,
  fetchNetwork,
  fetchOrders,
  fetchParts,
  loadCache,
  updateAlert,
} from './lib/api';

function SpareLinkShell() {
  const { addToast } = useToast();

  const [parts, setParts] = useState<Part[]>(() => loadCache<Part[]>('parts') || []);
  const [alerts, setAlerts] = useState<LineDownAlert[]>(
    () => loadCache<LineDownAlert[]>('alerts') || []
  );
  const [orders, setOrders] = useState<DispatchOrder[]>(
    () => loadCache<DispatchOrder[]>('orders') || []
  );
  const [network, setNetwork] = useState<NetworkPayload | null>(() =>
    loadCache<NetworkPayload>('network')
  );
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastPrefill, setBroadcastPrefill] = useState<{
    query?: string;
    category?: Category;
    zone?: Zone;
  }>({});

  const refreshAll = useCallback(async () => {
    try {
      setApiError(null);
      const [partsData, alertsData, ordersData, networkData] = await Promise.all([
        fetchParts(),
        fetchAlerts(),
        fetchOrders(),
        fetchNetwork(),
      ]);
      setParts(partsData);
      setAlerts(alertsData);
      setOrders(ordersData);
      setNetwork(networkData);
    } catch (err: any) {
      console.error('SpareLink sync error:', err);
      setApiError(err?.message || 'Unable to sync with SpareLink database');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleOpenBroadcast = (prefill?: {
    query?: string;
    category?: Category;
    zone?: Zone;
  }) => {
    setBroadcastPrefill(prefill || {});
    setBroadcastOpen(true);
  };

  const handleResolveAlert = async (id: number) => {
    try {
      await updateAlert(id, {
        status: 'FULFILLED',
        matched_supplier: 'Patel Engineering Tools',
      });
      await refreshAll();
      addToast(
        'Line-Down Alert Fulfilled',
        'Marked as resolved and logged in Nagpur pilot telemetry.',
        'success'
      );
    } catch (err: any) {
      addToast('Update Failed', err?.message || 'Could not update alert.', 'error');
    }
  };

  const handleOrderCreated = async (_order: DispatchOrder) => {
    await refreshAll();
  };

  const activeAlertsCount = alerts.filter((a) => a.status === 'BROADCASTING').length;
  const activeOrdersCount = orders.filter((o) => o.status_step < 4).length;

  return (
    <Layout
      activeAlertsCount={activeAlertsCount}
      activeOrdersCount={activeOrdersCount}
      onOpenBroadcast={() => handleOpenBroadcast()}
    >
      {apiError && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-800">
          <span>
            <strong>Network Sync Notice:</strong> {apiError}
          </span>
          <button
            onClick={refreshAll}
            className="px-3 py-1 rounded-lg bg-red-700 text-white font-semibold cursor-pointer"
          >
            Retry Sync
          </button>
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <Dashboard
              network={network}
              parts={parts}
              alerts={alerts}
              orders={orders}
              loading={loading}
              onOpenBroadcast={() => handleOpenBroadcast()}
              onResolveAlert={handleResolveAlert}
            />
          }
        />
        <Route
          path="/finder"
          element={
            <EmergencyFinder
              parts={parts}
              loading={loading}
              onOrderCreated={handleOrderCreated}
              onOpenBroadcast={handleOpenBroadcast}
            />
          }
        />
        <Route
          path="/inventory"
          element={<SellerInventory parts={parts} onRefresh={refreshAll} />}
        />
        <Route
          path="/orders"
          element={
            <OrderTracker
              orders={orders}
              loading={loading}
              onRefresh={refreshAll}
            />
          }
        />
        <Route
          path="/pilot"
          element={
            <PilotAnalytics
              network={network}
              alerts={alerts}
              loading={loading}
              onResolveAlert={handleResolveAlert}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <BroadcastAlertModal
        isOpen={broadcastOpen}
        onClose={() => setBroadcastOpen(false)}
        initialQuery={broadcastPrefill.query}
        initialCategory={broadcastPrefill.category}
        initialZone={broadcastPrefill.zone}
        onAlertCreated={refreshAll}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <SpareLinkShell />
      </ToastProvider>
    </HashRouter>
  );
}
