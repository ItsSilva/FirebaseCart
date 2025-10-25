import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../redux/store";
import { useEffect, useState } from "react";
import { getDocs, collection, deleteDoc, doc, query } from "firebase/firestore";
import { db } from "../services/firebaseConfig";
import type { Product, CartProduct } from "../types/productsType";
import { clearCart, setCart, removeFromCart } from "../redux/slices/productsSlice";
import { useNavigate } from "react-router-dom";

interface GroupedProduct extends Product {
  quantity: number;
  docIds: string[];
}

export const Cart = () => {
  const cartSlice = useSelector((state: RootState) => state.productsSlice.cart);
  const userID = useSelector((state: RootState) => state.auth.userID);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [groupedProducts, setGroupedProducts] = useState<GroupedProduct[]>([]);

  useEffect(() => {
    const getCart = async () => {
      dispatch(clearCart());

      const q = query(collection(db, "users", userID, "cart"));
      const querySnapshot = await getDocs(q);
      
      querySnapshot.forEach((doc) => {
        const productData = doc.data() as Product;
        dispatch(setCart({ ...productData, docId: doc.id }));
      });
    };

    getCart();
  }, [dispatch, userID]);

  // Agrupar productos por ID
  useEffect(() => {
    const grouped = cartSlice.reduce((acc: GroupedProduct[], product: CartProduct) => {
      const existingProduct = acc.find((p) => p.id === product.id);
      
      if (existingProduct) {
        existingProduct.quantity += 1;
        existingProduct.docIds.push(product.docId);
      } else {
        acc.push({
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          docIds: [product.docId],
        });
      }
      
      return acc;
    }, []);

    setGroupedProducts(grouped);
  }, [cartSlice]);

  const handleRemoveFromCart = async (product: GroupedProduct) => {
    try {
      const deletePromises = product.docIds.map((docId) =>
        deleteDoc(doc(db, "users", userID, "cart", docId))
      );
      await Promise.all(deletePromises);

      dispatch(removeFromCart(product.id));

      setGroupedProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (error) {
      console.error("Error al eliminar del carrito:", error);
    }
  };

  const calculateTotal = () => {
    return groupedProducts.reduce(
      (total, product) => total + product.price * product.quantity,
      0
    );
  };

  return (
    <>
      <button onClick={() => navigate("/home")}>← Volver a la tienda</button>
      <h1>Tu carrito de compras</h1>
      {groupedProducts.length === 0 ? (
        <p>Tu carrito está vacío</p>
      ) : (
        <>
          {groupedProducts.map((product) => (
            <div key={product.id}>
              <h3>
                {product.name} {product.quantity > 1 ? `x${product.quantity}` : ""}
              </h3>
              <h3>${product.price} c/u</h3>
              <h3>Subtotal: ${product.price * product.quantity}</h3>
              <button onClick={() => handleRemoveFromCart(product)}>
                Eliminar del carrito
              </button>
            </div>
          ))}
          <hr />
          <h2>Total: ${calculateTotal()}</h2>
        </>
      )}
    </>
  );
};