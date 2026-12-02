export const LADAKH_ELEVATION_PROFILE = {
  width: 320,
  height: 90,
  chartBottom: 64,
  plotLeft: 38,
  plotRight: 318,
  plotHeight: 48,
  distanceDomain: [0, 132.4],
  elevationDomain: [4400, 6000],
  ticks: [4400, 4800, 5200, 5600, 6000],
  defaultDataset: 'summer',
  colors: {
    summer: '#f18700'
  },
  datasets: {
    summer: {
      points: [
        {
          id: 'ladakh-korzok',
          label: 'Korzok',
          distance: 0,
          elevation: 4658
        },
        {
          id: 'ladakh-korzok-phu',
          label: 'Korzok Phu',
          distance: 14.1,
          elevation: 5486
        },
        {
          id: 'ladakh-lyagar-la',
          label: 'Lyagar La',
          distance: 26.5,
          elevation: 5856
        },
        {
          id: 'ladakh-manechan',
          label: 'Manechan',
          distance: 55.8,
          elevation: 4935
        },
        {
          id: 'ladakh-kyangdam',
          label: 'Kiangdam',
          distance: 77.7,
          elevation: 4566
        },
        {
          id: 'ladakh-norbu-sumdo',
          label: 'Norbu Sumdo',
          distance: 87.7,
          elevation: 4719
        },
        {
          id: 'ladakh-tegazung',
          label: 'Tegazung',
          distance: 132.4,
          elevation: 4454
        }
      ]
    }
  }
};
