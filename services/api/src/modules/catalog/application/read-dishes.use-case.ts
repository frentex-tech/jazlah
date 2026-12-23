import { Inject, Injectable } from '@nestjs/common';
import type { DishSummary } from '../domain/dish-summary.type';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';

/**
 * The dishes with these ids, active or not (KIT-API-1): the kitchens module names the
 * dishes a kitchen cooks and checks the ids an admin sends. Unknown ids are left out.
 */
@Injectable()
export class ReadDishesUseCase {
  constructor(
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
  ) {}

  async execute(ids: readonly string[]): Promise<DishSummary[]> {
    return (await this.dishes.findByIds(ids)).map((dish) => ({
      id: dish.id,
      name: dish.name,
      servesPeople: dish.servesPeople,
      isActive: dish.isActive,
      cost: dish.cost,
    }));
  }
}
