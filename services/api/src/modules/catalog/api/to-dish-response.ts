import type { DishView } from '../application/dish-view.type';
import type { DishResponseDto } from './dto/dish-response.dto';

/** A dish as admins read it. */
export function toDishResponse(view: DishView): DishResponseDto {
  return {
    id: view.dish.id,
    name: view.dish.name,
    servesPeople: view.dish.servesPeople,
    costHalalas: view.dish.cost.halalas,
    isActive: view.dish.isActive,
    kitchensCount: view.kitchensCount,
    createdAt: view.dish.createdAt,
  };
}
