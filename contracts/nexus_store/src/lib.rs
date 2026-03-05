#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype,
    Address, Env, String, symbol_short,
};


#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Message(Address),
    Count,
}


#[contract]
pub struct NexusStore;

#[contractimpl]
impl NexusStore {
    
    pub fn set_message(env: Env, author: Address, text: String) {
        author.require_auth();

        env.storage()
            .persistent()
            .set(&DataKey::Message(author.clone()), &text);

        let count: u32 = env
            .storage()
            .instance()
            .get(&DataKey::Count)
            .unwrap_or(0u32);
        let new_count = count + 1;
        env.storage()
            .instance()
            .set(&DataKey::Count, &new_count);
            
        env.events().publish(
            (symbol_short!("message"), symbol_short!("set")),
            (author, text),
        );
    }

    
    pub fn get_message(env: Env, author: Address) -> String {
        env.storage()
            .persistent()
            .get(&DataKey::Message(author))
            .unwrap_or(String::from_str(&env, ""))
    }

    pub fn get_count(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::Count)
            .unwrap_or(0u32)
    }
}


#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::{testutils::Address as _, Env};

    #[test]
    fn test_set_and_get_message() {
        let env = Env::default();
        env.mock_all_auths();
        let contract_id = env.register(NexusStore, ());
        let client = NexusStoreClient::new(&env, &contract_id);

        let author = Address::generate(&env);
        let text = String::from_str(&env, "Hello, Stellar!");

        client.set_message(&author, &text);
        let stored = client.get_message(&author);
        assert_eq!(stored, text);
    }

    #[test]
    fn test_get_count_increments() {
        let env = Env::default();
        env.mock_all_auths();
        let contract_id = env.register(NexusStore, ());
        let client = NexusStoreClient::new(&env, &contract_id);

        let alice = Address::generate(&env);
        let bob = Address::generate(&env);

        assert_eq!(client.get_count(), 0);
        client.set_message(&alice, &String::from_str(&env, "Hi from Alice"));
        assert_eq!(client.get_count(), 1);
        client.set_message(&bob, &String::from_str(&env, "Hi from Bob"));
        assert_eq!(client.get_count(), 2);
    }

    #[test]
    fn test_empty_message_for_unknown_author() {
        let env = Env::default();
        env.mock_all_auths();
        let contract_id = env.register(NexusStore, ());
        let client = NexusStoreClient::new(&env, &contract_id);

        let stranger = Address::generate(&env);
        let result = client.get_message(&stranger);
        assert_eq!(result, String::from_str(&env, ""));
    }

    #[test]
    fn test_last_write_wins() {
        let env = Env::default();
        env.mock_all_auths();
        let contract_id = env.register(NexusStore, ());
        let client = NexusStoreClient::new(&env, &contract_id);

        let author = Address::generate(&env);
        client.set_message(&author, &String::from_str(&env, "First message"));
        client.set_message(&author, &String::from_str(&env, "Updated message"));

        let stored = client.get_message(&author);
        assert_eq!(stored, String::from_str(&env, "Updated message"));
        // Counter incremented twice
        assert_eq!(client.get_count(), 2);
    }
}
