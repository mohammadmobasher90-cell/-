import hqArt from '../assets/images/clash_hq_terminal_1798431917630.jpg';
import atcArt from '../assets/images/clash_atc_tower_1798431918442.jpg';
import fuelArt from '../assets/images/clash_fuel_depot_1798431918631.jpg';
import dutyFreeArt from '../assets/images/clash_dutyfree_hub_1798431919682.jpg';
import hangarArt from '../assets/images/clash_cargo_hangar_1798431920242.jpg';
import baggageArt from '../assets/images/clash_baggage_hub_1798431919560.jpg';
import { PlacedBuildingKind } from './types';

export const CORE_BUILDING_ART: Record<string, string> = {
  hq: hqArt,
  atc_tower: atcArt,
  fuel_depot: fuelArt,
  commercial_hub: dutyFreeArt,
  maintenance_hangar: hangarArt,
  baggage_hub: baggageArt,
};

export const PLACED_BUILDING_ART: Partial<Record<PlacedBuildingKind, string>> = {
  fuel_tank: fuelArt,
  duty_shop: dutyFreeArt,
  vip_lounge: hqArt,
  radar_dish: atcArt,
  cargo_annex: baggageArt,
};
