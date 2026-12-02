export const ARUNACHAL_ELEVATION_PROFILE = {
  width: 320,
  height: 90,
  chartBottom: 64,
  plotLeft: 38,
  plotRight: 318,
  plotHeight: 48,
  distanceDomain: [0, 88.314],
  elevationDomain: [2800, 4600],
  ticks: [2800, 3200, 3600, 4000, 4400],
  defaultDataset: 'seasonal',
  colors: {
    seasonal: '#f18700'
  },
  datasets: {
    seasonal: {
      points: [
        { id: 'arunachal-nagazhur-start', label: 'Nagazhur', distance: 0, elevation: 2900 },
        { id: 'arunachal-tseringmo-spring', label: 'Tseringmo', distance: 2.743, elevation: 2960 },
        { id: 'arunachal-tom-hill', label: 'Tom Hill', distance: 15.217, elevation: 2900 },
        { id: 'arunachal-nguybuche', label: 'Nguybuche', distance: 19.388, elevation: 3545 },
        { id: 'arunachal-yangdoh', label: 'Yangdoh', distance: 29.186, elevation: 4400 },
        { id: 'arunachal-khawa', label: 'Khawa', distance: 39.916, elevation: 4240 },
        { id: 'arunachal-se-la-top', label: 'Se La Top', distance: 56.851, elevation: 4230 },
        { id: 'arunachal-dhungkar-tso', label: 'Dhungkar Tso', distance: 64.772, elevation: 4330 },
        { id: 'arunachal-dholung', label: 'Dholung', distance: 75.08, elevation: 4350 },
        { id: 'arunachal-pembetang', label: 'Pembetang', distance: 84.135, elevation: 2930 },
        { id: 'arunachal-tseringmo-return', label: 'Tseringmo', distance: 85.571, elevation: 2960 },
        { id: 'arunachal-nagazhur-return', label: 'Nagazhur', distance: 88.314, elevation: 2900 }
      ]
    }
  }
};
