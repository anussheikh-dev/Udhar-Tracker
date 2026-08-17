export const options = { headerShown: false };

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Alert, Modal, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// SMART STORAGE: Mobile = AsyncStorage, PC Web = localStorage
const storage = {
  getItem: async (key) => {
    if (Platform.OS === 'web') return localStorage.getItem(key);
    return AsyncStorage.getItem(key);
  },
  setItem: async (key, value) => {
    if (Platform.OS === 'web') return localStorage.setItem(key, value);
    return AsyncStorage.setItem(key, value);
  },
  clear: async () => {
    if (Platform.OS === 'web') return localStorage.clear();
    return AsyncStorage.clear();
  }
};

export default function App() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [search, setSearch] = useState('');
  const [people, setPeople] = useState([]);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [debtModal, setDebtModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(null);
  const [newDebtAmount, setNewDebtAmount] = useState('');
  const [newDebtDesc, setNewDebtDesc] = useState('');
  const [payAmount, setPayAmount] = useState('');

  const STORAGE_KEY = '@debt_tracker_data';
  const getTodayDate = () => new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });

  useEffect(() => { loadData(); }, []);
  useEffect(() => { saveData(); }, [people]);

  const loadData = async () => {
    try {
      const jsonValue = await storage.getItem(STORAGE_KEY);
      if (jsonValue) setPeople(JSON.parse(jsonValue));
    } catch (e) { console.log("Load Error", e); }
  };

  const saveData = async () => {
    try { await storage.setItem(STORAGE_KEY, JSON.stringify(people)); }
    catch (e) { console.log("Save Error", e); }
  };

  const addPerson = () => {
    if(name.trim() === '') return Alert.alert("Error", "Name likhna zaroori hai");
    setPeople([...people, { id: Date.now().toString(), name, phone, address, debts: [] }]);
    setName(''); setPhone(''); setAddress('');
  }

  const addDebtToPerson = () => {
    if(!selectedPerson || newDebtAmount === '') return Alert.alert("Error", "Amount likhna zaroori hai");
    setPeople(people.map(p => p.id === selectedPerson.id? {
   ...p, debts: [...p.debts, { id: Date.now().toString(), amount: Number(newDebtAmount), paid: 0, desc: newDebtDesc, date: getTodayDate(), payments: [] }]
    } : p));
    setDebtModal(false); setNewDebtAmount(''); setNewDebtDesc('');
  }

  const addPayment = () => {
    if(!paymentModal || payAmount === '') return;
    const amount = Number(payAmount);
    setPeople(people.map(p => p.id === paymentModal.personId? {
   ...p, debts: p.debts.map(d => d.id === paymentModal.debtId? {...d, paid: d.paid + amount, payments: [...d.payments, {date: getTodayDate(), amount}]} : d)
    } : p));
    setPaymentModal(null); setPayAmount('');
  }

  const deleteDebt = (personId, debtId) => {
    if(Platform.OS === 'web'){
      if(confirm("Ye qarz delete karna hai?")) setPeople(people.map(p => p.id === personId? {...p, debts: p.debts.filter(d => d.id!== debtId)} : p));
    } else {
      Alert.alert("Delete Debt", "Confirm?", [{text: "Cancel"}, {text: "Delete", style: 'destructive', onPress: () => setPeople(people.map(p => p.id === personId? {...p, debts: p.debts.filter(d => d.id!== debtId)} : p))}]);
    }
  }

  const deletePerson = (personId) => {
    if(Platform.OS === 'web'){
      if(confirm("Pakka is customer ko delete karna hai?")) setPeople(people.filter(p => p.id!== personId));
    } else {
      Alert.alert("Delete Customer", "Pakka delete karna hai?", [{text: "Cancel"}, {text: "Delete", style: 'destructive', onPress: () => setPeople(people.filter(p => p.id!== personId))}]);
    }
  }

  const clearAllData = async () => {
    if(Platform.OS === 'web'){
      if(confirm("Sab data delete karna hai?")){ await storage.clear(); setPeople([]); }
    } else {
      Alert.alert("Clear All", "Sab delete karna hai?", [{text: "Cancel"}, {text: "Delete", style: 'destructive', onPress: async () => { await storage.clear(); setPeople([]); }}]);
    }
  }

  const filteredPeople = people.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const getTotal = (debts) => debts.reduce((sum, d) => sum + (d.amount - d.paid), 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Debt Tracker PKR</Text>
        <TouchableOpacity style={styles.clearAllBtn} onPress={clearAllData}>
          <Text style={styles.clearAllText}>Clear All</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBox}>
        <TextInput style={styles.searchInput} placeholder="🔍 Search Person..." placeholderTextColor="#888" value={search} onChangeText={setSearch}/>
      </View>

      <ScrollView style={styles.inputBox} keyboardShouldPersistTaps="handled">
        <TextInput style={styles.input} placeholder="Full Name" placeholderTextColor="#888" value={name} onChangeText={setName}/>
        <TextInput style={styles.input} placeholder="Phone Number" placeholderTextColor="#888" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/>
        <TextInput style={styles.input} placeholder="Address" placeholderTextColor="#888" value={address} onChangeText={setAddress}/>
        <TouchableOpacity style={styles.addButton} onPress={addPerson}><Text style={styles.addButtonText}>ADD PERSON</Text></TouchableOpacity>
      </ScrollView>

      <ScrollView contentContainerStyle={{paddingBottom: 50}}>
        {filteredPeople.length === 0 && <Text style={{color:'#888', textAlign:'center', marginTop:20}}>Koi customer nahi hai</Text>}

        {filteredPeople.map((item) => (
          <View key={item.id} style={styles.personCard}>
            <View style={styles.personHeader}>
              <View style={{flex: 1}}>
                <Text style={styles.personName}>{item.name}</Text>
                <Text style={styles.personDetail}>📞 {item.phone}</Text>
                <Text style={styles.personDetail}>📍 {item.address}</Text>
                <Text style={styles.totalDebt}>Total Due: {getTotal(item.debts).toLocaleString()} PKR</Text>
              </View>
              <View>
                <TouchableOpacity style={styles.addDebtBtn} onPress={() => {setSelectedPerson(item); setDebtModal(true)}}>
                  <Text style={styles.addDebtBtnText}>+ Add Debt</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deletePersonBtn} onPress={() => deletePerson(item.id)}>
                  <Text style={styles.deletePersonBtnText}>🗑 Delete</Text>
                </TouchableOpacity>
              </View>
            </View>

            {item.debts.map(debt => (
              <View key={debt.id} style={styles.debtCard}>
                <View style={{flex: 1}}>
                  <Text style={styles.debtDesc}>📝 {debt.desc || 'No Description'}</Text>
                  <Text style={styles.debtDate}>{debt.date}</Text>
                  <Text style={styles.debtAmount}>Total: {debt.amount.toLocaleString()} PKR</Text>
                  <Text style={styles.debtRemaining}>Remaining: {(debt.amount - debt.paid).toLocaleString()} PKR</Text>
                </View>
                <View>
                  <TouchableOpacity onPress={() => setPaymentModal({personId: item.id, debtId: debt.id})}>
                    <Text style={styles.payButton}>+ Payment</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteDebt(item.id, debt.id)}>
                    <Text style={styles.deleteButton}>Delete Debt</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal visible={debtModal} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add Debt for {selectedPerson?.name}</Text>
            <TextInput style={styles.input} placeholder="Amount PKR" placeholderTextColor="#888" value={newDebtAmount} onChangeText={setNewDebtAmount} keyboardType="numeric"/>
            <TextInput style={styles.input} placeholder="Description" placeholderTextColor="#888" value={newDebtDesc} onChangeText={setNewDebtDesc}/>
            <TouchableOpacity style={styles.addButton} onPress={addDebtToPerson}><Text style={styles.addButtonText}>ADD DEBT</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setDebtModal(false)}><Text style={styles.cancelButton}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={!!paymentModal} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add Payment</Text>
            <TextInput style={styles.input} placeholder="Enter Amount PKR" placeholderTextColor="#888" value={payAmount} onChangeText={setPayAmount} keyboardType="numeric"/>
            <TouchableOpacity style={styles.addButton} onPress={addPayment}><Text style={styles.addButtonText}>SAVE PAYMENT</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setPaymentModal(null)}><Text style={styles.cancelButton}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D0D' },
  header: { padding: 20, backgroundColor: '#1A1A1A', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff' },
  clearAllBtn: { backgroundColor: '#FF3B30', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  clearAllText: { color: '#fff', fontWeight: 'bold' },
  searchBox: { margin: 15 },
  searchInput: { backgroundColor: '#1A1A1A', padding: 14, borderRadius: 12, fontSize: 16, color: '#fff' },
  inputBox: { backgroundColor: '#1A1A1A', margin: 15, padding: 15, borderRadius: 16, maxHeight: 200 },
  input: { borderWidth: 1, borderColor: '#333', padding: 14, marginBottom: 10, borderRadius: 10, fontSize: 16, backgroundColor: '#2C2C2E', color: '#fff' },
  addButton: { backgroundColor: '#0A84FF', padding: 16, borderRadius: 10, alignItems: 'center' },
  addButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  personCard: { backgroundColor: '#1A1A1A', margin: 15, padding: 15, borderRadius: 16 },
  personHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  personName: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  personDetail: { fontSize: 14, color: '#AAA', marginTop: 3 },
  totalDebt: { fontSize: 16, fontWeight: 'bold', color: '#FF453A', marginTop: 8 },
  addDebtBtn: { backgroundColor: '#30D158', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8, marginBottom: 8 },
  addDebtBtnText: { color: '#fff', fontWeight: 'bold' },
  deletePersonBtn: { backgroundColor: '#FF453A', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8 },
  deletePersonBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  debtCard: { backgroundColor: '#2C2C2E', marginTop: 12, padding: 12, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between' },
  debtDesc: { fontSize: 15, color: '#0A84FF', fontWeight: '600' },
  debtDate: { fontSize: 12, color: '#888' },
  debtAmount: { fontSize: 14, color: '#AAA', marginTop: 4 },
  debtRemaining: { fontSize: 15, fontWeight: 'bold', color: '#FF453A' },
  payButton: { color: '#0A84FF', fontWeight: 'bold', fontSize: 15 },
  deleteButton: { color: '#FF453A', fontWeight: 'bold', fontSize: 14, marginTop: 8 },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)' },
  modalBox: { width: '90%', backgroundColor: '#1A1A1A', padding: 20, borderRadius: 16 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 15 },
  cancelButton: { color: '#AAA', textAlign: 'center', marginTop: 15 }
});