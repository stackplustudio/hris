import { PrismaService } from './prisma.service';
import { config } from '../../test/helpers';

describe('PrismaService', () => {
  it('mengikuti lifecycle koneksi tanpa menghubungi database nyata', async () => {
    const service = new PrismaService(config());
    const connect = jest.spyOn(service, '$connect').mockResolvedValue();
    const disconnect = jest.spyOn(service, '$disconnect').mockResolvedValue();
    await service.onModuleInit();
    await service.onModuleDestroy();
    expect(connect).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
