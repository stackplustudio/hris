import { AppController } from './app.controller';

describe('AppController', () => {
  it('tidak mengembalikan payload identitas request pada endpoint root', () => {
    expect(new AppController().getHello()).toEqual({
      message: 'StackPlus HRIS API',
    });
  });
});
