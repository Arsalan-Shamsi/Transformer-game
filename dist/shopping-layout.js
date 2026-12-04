// A dry mainland district north of Eastgate, opposite Willowbrook.
export const SHOPPING_DISTRICT = {
  name: 'EASTGATE SHOPPING DISTRICT',
  bounds: {minX: 900, maxX: 2120, minZ: -1230, maxZ: -710},
  west: 940, east: 2080, south: -760, aisle: -945, north: -1180,
  roadWidth: 28, pedestrianCount: 48, trafficCount: 16,
  stores: [
    {id: 'eastgate-centre', name: 'EASTGATE CENTRE', kind: 'mall', x: 1130, z: -1090, width: 288, depth: 120, height: 24, facing: 1, color: '#bfaa90', accent: '#366b74'},
    {id: 'aurora-mall', name: 'AURORA MALL', kind: 'mall', x: 1510, z: -1090, width: 310, depth: 120, height: 29, facing: 1, color: '#ccd4d1', accent: '#4b587b'},
    {id: 'cedar-galleria', name: 'CEDAR GALLERIA', kind: 'mall', x: 1890, z: -1090, width: 288, depth: 120, height: 20, facing: 1, color: '#b38771', accent: '#426c58'},
    {id: 'freshway', name: 'FRESHWAY GROCER', kind: 'grocery', x: 1130, z: -833, width: 206, depth: 74, height: 10, facing: -1, color: '#d1ccad', accent: '#477f5a'},
    {id: 'sunrise-foods', name: 'SUNRISE FOODS', kind: 'grocery', x: 1510, z: -833, width: 226, depth: 74, height: 12, facing: -1, color: '#c6b9a3', accent: '#b27438'},
    {id: 'corner-basket', name: 'CORNER BASKET', kind: 'grocery', x: 1890, z: -833, width: 206, depth: 74, height: 10, facing: -1, color: '#bccac5', accent: '#3d7182'}
  ]
};

export function shoppingRoutes() {
  const s = SHOPPING_DISTRICT;
  return [
    {id: 'shopping-west-link', name: 'Market West Avenue', width: s.roadWidth, paved: true, points: [[s.west, -570], [s.west, s.north]]},
    {id: 'shopping-east-link', name: 'Market East Avenue', width: s.roadWidth, paved: true, points: [[s.east, -570], [s.east, s.north]]},
    {id: 'shopping-south', name: 'Market Boulevard', width: s.roadWidth, paved: true, points: [[s.west, s.south], [s.east, s.south]]},
    {id: 'shopping-aisle', name: 'Shopping Centre Drive', width: 24, paved: true, points: [[s.west, s.aisle], [s.east, s.aisle]]},
    {id: 'shopping-north', name: 'Galleria Road', width: s.roadWidth, paved: true, points: [[s.west, s.north], [s.east, s.north]]}
  ];
}
