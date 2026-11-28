import { Controller, Get, Param, Query } from '@nestjs/common';
import { RestaurantsService } from './restaurants.service.js';

@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Get()
  discover(
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('search') search?: string,
    @Query('cuisine') cuisine?: string,
    @Query('pureVeg') pureVeg?: string,
    @Query('maxDistanceKm') maxDistanceKm?: string,
    @Query('sortBy') sortBy?: 'distance' | 'rating',
  ) {
    return this.restaurantsService.discover({
      lat: lat ? Number(lat) : undefined,
      lng: lng ? Number(lng) : undefined,
      search,
      cuisine,
      pureVeg: pureVeg === 'true',
      maxDistanceKm: maxDistanceKm ? Number(maxDistanceKm) : undefined,
      sortBy,
    });
  }

  @Get(':id/menu')
  getMenu(@Param('id') id: string) {
    return this.restaurantsService.getRestaurantWithMenu(id);
  }
}
