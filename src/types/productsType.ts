export interface Product {
  id: string;
  name: string;
  price: number;
}

export interface CartProduct extends Product {
  docId: string; // ID del documento en Firebase
}

export interface InitialState {
  products: Product[];
  cart: CartProduct[];
}