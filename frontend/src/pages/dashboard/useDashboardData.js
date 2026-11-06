import { useEffect, useState } from 'react';
import {
  apartmentsApi,
  buildingsApi,
  projectsApi,
  reportsApi,
  residentsApi,
  vehiclesApi,
} from '../../api';
import { P } from '../../api/permissions';
import { useAuth } from '../../context/AuthContext';
import { CURRENT_YEAR, recentRevenue } from './dashboardStats';

/** Only `totalCount` is read from these lists, so a single row keeps the payload tiny. */
const COUNT_ONLY = { MaxResultCount: 1 };

const isFulfilled = (result) => result.status === 'fulfilled';

async function loadProjects() {
  const projects = await projectsApi.list();
  return { projects: projects.length };
}

/** The building list already carries the apartment count, so one call fills two tiles. */
async function loadBuildings() {
  const page = await buildingsApi.list();
  const buildings = page.items ?? [];

  return {
    buildings: buildings.length,
    apartments: buildings.reduce((sum, building) => sum + (building.apartmentCount ?? 0), 0),
  };
}

async function loadOccupied() {
  // Rented and under-repair apartments are lived in too; only vacant ones are not occupied.
  const page = await apartmentsApi.list({ ...COUNT_ONLY, IsOccupied: true });
  return { occupied: page.totalCount };
}

async function loadResidents() {
  const page = await residentsApi.list(COUNT_ONLY);
  return { residents: page.totalCount };
}

async function loadVehicles() {
  const page = await vehiclesApi.list(COUNT_ONLY);
  return { vehicles: page.totalCount };
}

async function loadRevenue() {
  const overview = await reportsApi.overview({ year: CURRENT_YEAR });

  return {
    collected: overview.collectedRevenue,
    outstanding: overview.outstandingRevenue,
    collectionRate: overview.collectionRate,
    series: recentRevenue(overview.monthlyRevenue),
  };
}

/**
 * The counts behind the dashboard tiles and the revenue series behind its chart.
 *
 * Every request is gated by the permission that protects the endpoint, they run together rather
 * than one after another, and each one is settled on its own: a role that may read residents but
 * not buildings still gets its residents tile, and a failing endpoint only leaves its own tile
 * empty. Nothing is reported to the user — these tiles are a summary, not the screen's purpose.
 */
export function useDashboardData() {
  const { can } = useAuth();
  const [stats, setStats] = useState({});
  const [revenue, setRevenue] = useState([]);

  // Read as booleans instead of closing over `can`: `can` gets a new identity on every auth
  // update, which would reload the dashboard for nothing, while a permission genuinely flipping
  // is precisely when the tiles behind it have to be fetched.
  const canViewProjects = can(P.projects.view);
  const canViewBuildings = can(P.buildings.view);
  const canViewApartments = can(P.apartments.view);
  const canViewResidents = can(P.residents.view);
  const canViewVehicles = can(P.vehicles.view);
  const canViewReports = can(P.reports.view);

  useEffect(() => {
    let active = true;

    async function load() {
      const loaders = [
        canViewProjects && loadProjects,
        canViewBuildings && loadBuildings,
        canViewApartments && loadOccupied,
        canViewResidents && loadResidents,
        canViewVehicles && loadVehicles,
        canViewReports && loadRevenue,
      ].filter(Boolean);

      const results = await Promise.allSettled(loaders.map((loader) => loader()));
      // The user may have left the dashboard while the slowest of the six was still running.
      if (!active) return;

      const merged = Object.assign({}, ...results.filter(isFulfilled).map((r) => r.value));
      const { series = [], ...counts } = merged;
      setStats(counts);
      setRevenue(series);
    }

    load();

    return () => {
      active = false;
    };
  }, [
    canViewApartments,
    canViewBuildings,
    canViewProjects,
    canViewReports,
    canViewResidents,
    canViewVehicles,
  ]);

  return { stats, revenue };
}
